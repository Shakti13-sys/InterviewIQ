"""
Drives the AI-module "thinking" visualization the frontend already has
(`AIModulePipeline` / `AIThinkingVisualization`) with genuine real-time
progress: while an agent's LLM call is in flight, we emit periodic
`module_progress` ticks based on actual elapsed wall-clock time (capped at
90% until the call truly resolves), then emit 100% + `module_complete`.
This is real progress information (how long the call has actually been
running), not a canned animation.
"""
import asyncio
import time
from collections.abc import Awaitable, Callable
from typing import TypeVar

from app.core.logging import get_logger
from app.websocket.manager import manager

logger = get_logger(__name__)

T = TypeVar("T")

# Rough expected duration per LLM call, used only to scale the progress bar
# sensibly — actual completion always drives the final jump to 100%.
_EXPECTED_SECONDS = 3.5
_TICK_SECONDS = 0.2


async def run_module_with_progress(
    session_id: str,
    module: str,
    label: str,
    coro_factory: Callable[[], Awaitable[T]],
) -> T:
    await manager.send_event(session_id, {"type": "module_start", "module": module, "label": label})

    task = asyncio.ensure_future(coro_factory())
    start = time.monotonic()

    try:
        while not task.done():
            elapsed = time.monotonic() - start
            progress = min(90.0, (elapsed / _EXPECTED_SECONDS) * 90.0)
            await manager.send_event(
                session_id, {"type": "module_progress", "module": module, "progress": round(progress, 1)}
            )
            await asyncio.sleep(_TICK_SECONDS)
        result = task.result()
    except Exception:
        await manager.send_event(session_id, {"type": "module_error", "module": module})
        raise

    await manager.send_event(session_id, {"type": "module_progress", "module": module, "progress": 100})
    await manager.send_event(session_id, {"type": "module_complete", "module": module})
    return result
