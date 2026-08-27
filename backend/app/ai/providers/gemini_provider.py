"""Gemini provider using the google-genai SDK."""
import asyncio
import os

from app.ai.llm_client import LLMClient, LLMError
from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)

DEFAULT_MODEL = "gemini-2.0-flash"


class GeminiClient(LLMClient):
    provider_name: str = "gemini"

    def __init__(self) -> None:
        settings = get_settings()
        api_key = (getattr(settings, "GEMINI_API_KEY", "") or os.getenv("GEMINI_API_KEY", "") or os.getenv("GOOGLE_API_KEY", "")).strip()
        if not api_key:
            raise LLMError("GEMINI_API_KEY is not set. Add it to backend/.env")

        try:
            from google import genai
            self._client = genai.Client(api_key=api_key)
        except Exception as exc:
            raise LLMError(f"Failed to initialize Gemini client: {exc}") from exc

        self._model = (getattr(settings, "LLM_MODEL", None) or "").strip() or DEFAULT_MODEL
        self._max_retries = int(getattr(settings, "LLM_MAX_RETRIES", 2))

    async def complete_text(self, system: str, user: str, *, temperature: float = 0.7, json_mode: bool = False) -> str:
        last_exc: Exception | None = None
        for attempt in range(self._max_retries + 1):
            try:
                prompt_text = f"System Instructions:\n{system}\n\nUser Request:\n{user}" if system else user
                response = await asyncio.to_thread(
                    self._client.models.generate_content,
                    model=self._model,
                    contents=prompt_text,
                )
                text = response.text or ""
                if not text.strip():
                    raise LLMError("Gemini returned an empty response")
                return text
            except Exception as exc:
                last_exc = exc
                logger.warning("Gemini call failed (attempt %d/%d): %s", attempt + 1, self._max_retries + 1, exc)
                if attempt < self._max_retries:
                    await asyncio.sleep(1.0 * (attempt + 1))
        raise LLMError(f"Gemini call failed after retries: {last_exc}") from last_exc
