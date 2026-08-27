"""OpenAI provider. Uses the official `openai` SDK's async client."""
import asyncio

from app.ai.llm_client import LLMClient, LLMError
from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)

DEFAULT_MODEL = "gpt-4o-mini"


class OpenAIClient(LLMClient):
    provider_name = "openai"

    def __init__(self) -> None:
        settings = get_settings()
        if not settings.OPENAI_API_KEY:
            raise LLMError("OPENAI_API_KEY is not set. Add it to backend/.env")
        try:
            from openai import AsyncOpenAI
        except ImportError as exc:
            raise LLMError("openai package is not installed. Run: pip install openai") from exc

        self._client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY, timeout=settings.LLM_TIMEOUT_SECONDS)
        self._model = settings.LLM_MODEL or DEFAULT_MODEL
        self._max_retries = settings.LLM_MAX_RETRIES

    async def complete_text(self, system: str, user: str, *, temperature: float = 0.7, json_mode: bool = False) -> str:
        last_exc: Exception | None = None
        for attempt in range(self._max_retries + 1):
            try:
                completion = await self._client.chat.completions.create(
                    model=self._model,
                    temperature=temperature,
                    messages=[
                        {"role": "system", "content": system},
                        {"role": "user", "content": user},
                    ],
                )
                content = completion.choices[0].message.content
                if not content:
                    raise LLMError("OpenAI returned an empty response")
                return content
            except Exception as exc:  # noqa: BLE001
                last_exc = exc
                logger.warning("OpenAI call failed (attempt %s/%s): %s", attempt + 1, self._max_retries + 1, exc)
                await asyncio.sleep(0.5)
        raise LLMError(f"OpenAI call failed after retries: {last_exc}") from last_exc
