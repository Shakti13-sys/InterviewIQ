"""
Provider-agnostic LLM client.

Every agent talks to `LLMClient.complete_json` / `complete_text` only.
The concrete provider (Groq / Gemini / OpenAI / Anthropic) is selected once,
in `get_llm_client()`, based on `LLM_PROVIDER`. Swapping providers never
touches agent code.
"""
from __future__ import annotations

import abc
import json
import re

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)


class LLMError(RuntimeError):
    """Raised when the LLM call fails or returns unusable output."""


class LLMClient(abc.ABC):
    provider_name: str = "base"

    @abc.abstractmethod
    async def complete_text(self, system: str, user: str, *, temperature: float = 0.7, json_mode: bool = False) -> str:
        """Free-form text completion."""
        raise NotImplementedError

    async def complete_json(self, system: str, user: str, *, temperature: float = 0.3) -> dict:
        """
        Completion that must return valid JSON. We ask the model for JSON
        explicitly in the prompt (provider-agnostic) and defensively parse
        the response, repairing any minor syntax flaws.
        """
        raw = await self.complete_text(
            system=system + "\n\nRespond with ONLY a strictly valid JSON object. No unquoted keys, no trailing commas, no explanatory text outside the JSON.",
            user=user,
            temperature=temperature,
            json_mode=True,
        )
        return self._parse_json(raw)

    @staticmethod
    def _parse_json(raw: str) -> dict | list:
        if not raw or not raw.strip():
            raise LLMError("Model returned empty response.")

        text = raw.strip()

        # Step 1: Strip markdown code fences if present
        fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", text, re.IGNORECASE)
        if fence_match:
            text = fence_match.group(1).strip()

        # Step 2: Extract outermost JSON structure if surrounded by prose
        if not (text.startswith("{") or text.startswith("[")):
            brace_match = re.search(r"(\{[\s\S]*\}|\[[\s\S]*\])", text)
            if brace_match:
                text = brace_match.group(1).strip()

        # Step 3: Direct JSON load
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass

        # Step 4: Clean common LLM formatting flaws
        cleaned = text

        # Remove JavaScript style comments // ... and /* ... */
        cleaned = re.sub(r"//.*?\n", "\n", cleaned)
        cleaned = re.sub(r"/\*[\s\S]*?\*/", "", cleaned)

        # Remove trailing commas before closing braces/brackets (e.g. {"a": 1,} -> {"a": 1})
        cleaned = re.sub(r",\s*([\]}])", r"\1", cleaned)

        # Replace non-standard single/smart quotes
        cleaned = cleaned.replace("“", '"').replace("”", '"').replace("‘", "'").replace("’", "'")

        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            pass

        # Step 5: Safe AST fallback for single-quoted Python-dict style output
        try:
            import ast
            # Replace JavaScript boolean/null literals for ast
            py_text = re.sub(r"\btrue\b", "True", cleaned, flags=re.IGNORECASE)
            py_text = re.sub(r"\bfalse\b", "False", py_text, flags=re.IGNORECASE)
            py_text = re.sub(r"\bnull\b", "None", py_text, flags=re.IGNORECASE)
            val = ast.literal_eval(py_text)
            if isinstance(val, (dict, list)):
                return val
        except Exception:
            pass

        # Step 6: Regex repair for unquoted or single-quoted keys: {'key': -> {"key": or {key: -> {"key":
        try:
            repaired = re.sub(r"([{,]\s*)(['\"]?)(\w+)\2\s*:", r'\1"\3":', cleaned)
            repaired = re.sub(r",\s*([\]}])", r"\1", repaired)
            return json.loads(repaired)
        except Exception:
            pass

        logger.error("Failed to parse LLM JSON output | raw snippet=%s", raw[:800])
        raise LLMError("Model did not return valid JSON. Please try submitting again.")


def get_llm_client() -> LLMClient:
    settings = get_settings()
    provider = settings.LLM_PROVIDER.lower().strip()

    if provider == "groq":
        from app.ai.providers.groq_provider import GroqClient
        return GroqClient()
    if provider == "gemini":
        from app.ai.providers.gemini_provider import GeminiClient
        return GeminiClient()
    if provider == "openai":
        from app.ai.providers.openai_provider import OpenAIClient
        return OpenAIClient()
    if provider == "anthropic":
        from app.ai.providers.anthropic_provider import AnthropicClient
        return AnthropicClient()
    if provider == "mock":
        from app.ai.providers.mock_provider import MockClient
        return MockClient()

    raise LLMError(f"Unknown LLM_PROVIDER '{provider}'. Use groq | gemini | openai | anthropic | mock.")