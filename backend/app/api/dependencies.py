"""FastAPI dependency wiring.

Route handlers depend on these factories only. Day 4 registers a shared AI
provider on ``app.state.ai_provider`` and every operation service receives it
automatically — the route layer stays untouched.
"""

from __future__ import annotations

from fastapi import Request

from app.services.code_porting import CodePortingService
from app.services.documentation import DocumentationService
from app.services.provider import AIProvider
from app.services.test_generation import TestGenerationService


def get_ai_provider(request: Request) -> AIProvider | None:
    """Return the registered provider, or ``None`` while AI is unimplemented."""
    return getattr(request.app.state, "ai_provider", None)


def get_documentation_service(request: Request) -> DocumentationService:
    return DocumentationService(provider=get_ai_provider(request))


def get_test_generation_service(request: Request) -> TestGenerationService:
    return TestGenerationService(provider=get_ai_provider(request))


def get_code_porting_service(request: Request) -> CodePortingService:
    return CodePortingService(provider=get_ai_provider(request))
