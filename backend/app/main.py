from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.sessions import router as sessions_router
from app.api.ws_routes import router as ws_router
from app.core.config import get_settings
from app.core.logging import configure_logging, get_logger
from app.db.base import Base
from app.db.session import engine
from app.middleware.error_handler import register_exception_handlers
from app.middleware.rate_limit import RateLimitMiddleware
from app.middleware.request_logging import RequestLoggingMiddleware

# Import models so they're registered on Base.metadata before create_all runs
from app.models import interview  # noqa: F401

configure_logging()
logger = get_logger(__name__)
settings = get_settings()


from sqlalchemy import text


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Migrate SQLite columns if added
        try:
            res = await conn.execute(text("PRAGMA table_info(questions)"))
            cols = {row[1] for row in res.fetchall()}
            if "persona_id" not in cols:
                await conn.execute(text("ALTER TABLE questions ADD COLUMN persona_id VARCHAR(40) DEFAULT 'alex_tech'"))
        except Exception:
            pass

        try:
            res = await conn.execute(text("PRAGMA table_info(evaluations)"))
            cols = {row[1] for row in res.fetchall()}
            if "persona_id" not in cols:
                await conn.execute(text("ALTER TABLE evaluations ADD COLUMN persona_id VARCHAR(40)"))
        except Exception:
            pass

    logger.info("Database ready. LLM provider = %s", settings.LLM_PROVIDER)
    yield
    await engine.dispose()


app = FastAPI(
    title=settings.APP_NAME,
    description="Multi-agent AI mock interview backend (Interviewer / Evaluator / Coach agents).",
    version="1.0.0",
    lifespan=lifespan,
)

register_exception_handlers(app)

app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(sessions_router)
app.include_router(ws_router)


@app.get("/", tags=["health"])
async def root():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "env": settings.ENV,
        "llm_provider": settings.LLM_PROVIDER,
        "version": "1.0.0",
    }


@app.get("/api/v1/health", tags=["health"])
async def health():
    return {"status": "ok", "llm_provider": settings.LLM_PROVIDER}
