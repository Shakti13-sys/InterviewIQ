"""
Lightweight in-process rate limiter (token bucket per client IP). No Redis
dependency — appropriate for a single-instance prototype. Swap for a
Redis-backed limiter before running multiple backend instances.
"""
import time

from fastapi import Request, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import get_settings


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app):
        super().__init__(app)
        self.settings = get_settings()
        self._buckets: dict[str, list[float]] = {}

    async def dispatch(self, request: Request, call_next):
        # Always allow CORS preflight, WebSocket handshakes, and health checks
        if request.method == "OPTIONS" or request.url.path.startswith("/ws/") or request.url.path in ("/api/v1/health", "/", "/docs", "/openapi.json"):
            return await call_next(request)

        client_ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        window = 60.0
        limit = self.settings.RATE_LIMIT_PER_MINUTE

        bucket = self._buckets.setdefault(client_ip, [])
        # drop timestamps outside the window
        cutoff = now - window
        while bucket and bucket[0] < cutoff:
            bucket.pop(0)

        if len(bucket) >= limit:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"error": "rate_limited", "detail": "Too many requests. Please slow down."},
            )

        bucket.append(now)
        return await call_next(request)
