"""Anthropic (Claude) provider. Uses the official `anthropic` SDK's async client."""
import asyncio

from app.ai.llm_client import LLMClient, LLMError
from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)

DEFAULT_MODEL = "claude-sonnet-4-6"


class AnthropicClient(LLMClient):
    provider_name = "anthropic"

    def __init__(self) -> None:
        settings = get_settings()
        if not settings.ANTHROPIC_API_KEY:
            raise LLMError("ANTHROPIC_API_KEY is not set. Add it to backend/.env")
        try:
            from anthropic import AsyncAnthropic
        except ImportError as exc:
            raise LLMError("anthropic package is not installed. Run: pip install anthropic") from exc

        self._client = AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY, timeout=settings.LLM_TIMEOUT_SECONDS)
        self._model = settings.LLM_MODEL or DEFAULT_MODEL
        self._max_retries = settings.LLM_MAX_RETRIES

    async def complete_text(self, system: str, user: str, *, temperature: float = 0.7, json_mode: bool = False) -> str:
        last_exc: Exception | None = None
        for attempt in range(self._max_retries + 1):
            try:
                message = await self._client.messages.create(
                    model=self._model,
                    max_tokens=2000,
                    temperature=temperature,
                    system=system,
                    messages=[{"role": "user", "content": user}],
                )
                text = "".join(block.text for block in message.content if block.type == "text")
                if not text:
                    raise LLMError("Anthropic returned an empty response")
                return text
            except Exception as exc:  # noqa: BLE001
                last_exc = exc
                logger.warning("Anthropic call failed (attempt %s/%s): %s", attempt + 1, self._max_retries + 1, exc)
                await asyncio.sleep(0.5)
        raise LLMError(f"Anthropic call failed after retries: {last_exc}") from last_exc
