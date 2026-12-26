"""ARCANA FastAPI application factory and ASGI entry point.

Run with::

    uvicorn app.main:app --reload --port 8000
"""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from app.api.error_handlers import register_exception_handlers
from app.api.middleware import BodySizeLimitMiddleware, RequestContextMiddleware
from app.api.routes import document, health, port, tests
from app.core.config import Settings, get_settings
from app.services.providers import create_provider

logger = logging.getLogger("arcana")

API_DESCRIPTION = """
ARCANA is an AI-powered code intelligence workspace.

This build (**Day 4**) connects the three operations to a shared,
provider-independent AI adapter:

* **Illuminate** — add comments and docstrings (`POST /api/v1/document`)
* **Prove** — generate test cases (`POST /api/v1/tests`)
* **Transmute** — port code between languages (`POST /api/v1/port`)

Requests are validated (languages, documentation settings, framework
compatibility, coverage preferences, payload size) before reaching the
provider. A configured OpenAI-compatible provider (DeepRelay/DeepSeek by
default) returns real generated code; an unconfigured deployment answers
**HTTP 501** with the structured error envelope instead of fabricated code.
Nothing is executed.
"""

OPENAPI_TAGS = [
    {
        "name": "system",
        "description": "Health and capability metadata.",
    },
    {
        "name": "illuminate",
        "description": "Documentation generation — comments and docstrings.",
    },
    {
        "name": "prove",
        "description": "Test generation for the supported frameworks.",
    },
    {
        "name": "transmute",
        "description": "Code porting between supported languages.",
    },
]


def configure_logging(settings: Settings) -> None:
    """Configure root logging once, at the level requested by the environment."""
    level = getattr(logging, settings.log_level.upper(), logging.INFO)
    logging.basicConfig(
        level=level,
        format="%(asctime)s %(levelname)-8s %(name)s - %(message)s",
    )
    # Request bodies, headers and provider credentials are never logged.


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()

    # Day 4: construct the shared AI provider once and publish it on
    # ``app.state.ai_provider``. ``create_provider`` returns ``None`` for an
    # unconfigured deployment, which keeps the honest HTTP 501 behaviour.
    provider = create_provider(settings)
    app.state.ai_provider = provider

    if provider is not None:
        # Only non-sensitive metadata is logged — never the API key.
        logger.info(
            "AI provider ready (provider=%s, model=%s, timeout=%ss)",
            provider.config.name,
            provider.config.model,
            provider.config.timeout,
        )
    else:
        logger.info("AI provider not configured; operations will answer HTTP 501")

    logger.info(
        "%s %s ready (debug=%s, max_source_code_length=%s)",
        settings.app_name,
        settings.app_version,
        settings.debug,
        settings.max_source_code_length,
    )
    try:
        yield
    finally:
        if provider is not None:
            await provider.aclose()
        app.state.ai_provider = None
        logger.info("%s stopped", settings.app_name)


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build a configured application instance (also used by the tests)."""
    settings = settings or get_settings()
    configure_logging(settings)

    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=API_DESCRIPTION,
        openapi_tags=OPENAPI_TAGS,
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    # Middleware is applied outside-in in reverse registration order:
    # CORS -> request context -> body size limit -> routes.
    application.add_middleware(
        BodySizeLimitMiddleware,
        max_body_bytes=settings.max_request_body_bytes,
    )
    application.add_middleware(RequestContextMiddleware)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID"],
        max_age=600,
    )

    register_exception_handlers(application)

    application.include_router(health.router, prefix=settings.api_v1_prefix)
    application.include_router(document.router, prefix=settings.api_v1_prefix)
    application.include_router(tests.router, prefix=settings.api_v1_prefix)
    application.include_router(port.router, prefix=settings.api_v1_prefix)

    @application.get("/", include_in_schema=False)
    async def root() -> RedirectResponse:
        return RedirectResponse(url=application.docs_url or "/docs")

    return application


app = create_app()
