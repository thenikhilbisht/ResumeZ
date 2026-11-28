"""Main FastAPI application entry point for ResumeZ AI."""
from contextlib import asynccontextmanager
import logging
import re

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.admin import admin_router
from app.api.routes import router
from app.core.config import settings
from app.core.database import engine, get_db
from app.core.init_db import init_db

if not logging.getLogger().handlers:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
    )

logger = logging.getLogger("resumez.app")
VERCEL_ORIGIN_REGEX = r"https://.*\.vercel\.app"


def _cors_headers_for_request(request: Request) -> dict[str, str]:
    """Attach CORS headers on error responses that bypass CORSMiddleware."""
    origin = (request.headers.get("origin") or "").strip().rstrip("/")
    if not origin:
        return {}
    if origin in settings.allowed_origins or re.fullmatch(VERCEL_ORIGIN_REGEX, origin):
        return {
            "Access-Control-Allow-Origin": origin,
            "Vary": "Origin",
        }
    return {}


@asynccontextmanager
async def lifespan(app_instance: FastAPI):
    """Initialize database schema on startup and dispose connection pool on shutdown."""
    if engine is not None and app_instance.dependency_overrides.get(get_db) is None:
        try:
            init_db()
        except Exception as exc:
            logger.warning("Startup database initialization failed: %s", exc)
    yield
    if engine is not None and app_instance.dependency_overrides.get(get_db) is None:
        if hasattr(engine, "dispose"):
            engine.dispose()


app = FastAPI(
    title=settings.app_name,
    description="Backend API for the ResumeZ AI platform",
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_origin_regex=VERCEL_ORIGIN_REGEX,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With"],
)


@app.get("/health", tags=["system"])
def root_health_check():
    """Lightweight root health check endpoint for Render and infrastructure probes."""
    return {
        "status": "healthy",
        "service": settings.app_name,
        "environment": settings.environment,
        "database_configured": engine is not None,
    }


@app.exception_handler(404)
async def custom_404_handler(request: Request, exc):
    return JSONResponse(
        status_code=404,
        content={
            "error": {
                "code": "NOT_FOUND",
                "message": "The requested resource was not found.",
                "path": request.url.path,
            }
        },
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """
    Safely handle unexpected internal exceptions.
    In production, prevents stack traces and database credentials from leaking.
    """
    from fastapi import HTTPException
    from starlette.exceptions import HTTPException as StarletteHTTPException

    cors_headers = _cors_headers_for_request(request)

    if isinstance(exc, (HTTPException, StarletteHTTPException)):
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail} if isinstance(exc.detail, (str, dict, list)) else {"error": str(exc.detail)},
            headers=cors_headers,
        )

    if settings.environment.lower() == "production":
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "INTERNAL_SERVER_ERROR",
                    "message": "An unexpected server error occurred. Please try again later.",
                }
            },
            headers=cors_headers,
        )

    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": str(exc),
            }
        },
        headers=cors_headers,
    )


app.include_router(router)
app.include_router(admin_router, prefix=settings.api_v1_prefix)

