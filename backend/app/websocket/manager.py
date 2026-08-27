"""
Tracks live WebSocket connections per interview session and broadcasts
real-time events to them: AI-module "thinking" progress, follow-up
readiness, and next-question readiness. One session can have at most one
active tab in this app, but the manager supports multiple for safety.
"""
import asyncio

from fastapi import WebSocket

from app.core.logging import get_logger

logger = get_logger(__name__)


class ConnectionManager:
    def __init__(self) -> None:
        self._connections: dict[str, set[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, session_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        async with self._lock:
            self._connections.setdefault(session_id, set()).add(websocket)
        logger.info("WebSocket connected for session=%s", session_id)

    async def disconnect(self, session_id: str, websocket: WebSocket) -> None:
        async with self._lock:
            conns = self._connections.get(session_id)
            if conns and websocket in conns:
                conns.discard(websocket)
            if conns is not None and not conns:
                self._connections.pop(session_id, None)
        logger.info("WebSocket disconnected for session=%s", session_id)

    async def send_event(self, session_id: str, event: dict) -> None:
        conns = self._connections.get(session_id)
        if not conns:
            return
        dead: list[WebSocket] = []
        for ws in conns:
            try:
                await ws.send_json(event)
            except Exception:  # noqa: BLE001 - connection may have dropped
                dead.append(ws)
        for ws in dead:
            conns.discard(ws)


manager = ConnectionManager()
