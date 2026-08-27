import asyncio
import os
from groq import AsyncGroq

from app.ai.llm_client import LLMClient, LLMError
from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)

FALLBACK_MODELS = [
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.6-27b",
]

DEFAULT_MODEL = "llama-3.3-70b-versatile"
_cached_working_model: str | None = None


class GroqClient(LLMClient):
    provider_name: str = "groq"

    def __init__(self):
        global _cached_working_model
        settings = get_settings()
        api_key = (getattr(settings, "GROQ_API_KEY", "") or os.getenv("GROQ_API_KEY", "")).strip()
        if not api_key:
            raise LLMError("GROQ_API_KEY is not set. Please add your Groq API key to backend/.env")

        self._max_retries = int(getattr(settings, "LLM_MAX_RETRIES", 2))
        timeout = float(getattr(settings, "LLM_TIMEOUT_SECONDS", 45))
        self.client = AsyncGroq(api_key=api_key, timeout=timeout)
        configured_model = (getattr(settings, "LLM_MODEL", None) or "").strip()
        self.default_model = configured_model or _cached_working_model or DEFAULT_MODEL

    async def complete_text(self, system: str, user: str, *, temperature: float = 0.7, json_mode: bool = False) -> str:
        global _cached_working_model
        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": user})

        last_exc: Exception | None = None
        models_to_try = [self.default_model] + [m for m in FALLBACK_MODELS if m != self.default_model]

        for model_candidate in models_to_try:
            for attempt in range(self._max_retries + 1):
                try:
                    kwargs = {
                        "model": model_candidate,
                        "messages": messages,
                        "temperature": temperature,
                    }
                    if json_mode:
                        kwargs["response_format"] = {"type": "json_object"}

                    response = await self.client.chat.completions.create(**kwargs)
                    content = response.choices[0].message.content or ""
                    if not content.strip():
                        raise LLMError("Groq returned an empty completion.")
                    self.default_model = model_candidate
                    _cached_working_model = model_candidate
                    return content
                except Exception as exc:
                    last_exc = exc
                    err_str = str(exc)
                    if "invalid_api_key" in err_str.lower() or "401" in err_str:
                        logger.error("Groq authentication failed: invalid API key in backend/.env")
                        raise LLMError("Invalid Groq API key. Please check GROQ_API_KEY in backend/.env") from exc

                    if "model_not_found" in err_str or "does not exist" in err_str or "404" in err_str:
                        logger.info("Model %s not available on Groq, trying next candidate...", model_candidate)
                        break

                    # If response_format json_object caused an error on this model, retry without it
                    if json_mode and "response_format" in err_str.lower():
                        json_mode = False
                        continue

                    logger.warning(
                        "Groq API call failed on %s (attempt %d/%d): %s",
                        model_candidate,
                        attempt + 1,
                        self._max_retries + 1,
                        exc,
                    )
                    if attempt < self._max_retries:
                        await asyncio.sleep(1.0 * (attempt + 1))

        raise LLMError(f"Groq API error after trying models: {last_exc}") from last_exc