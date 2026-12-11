"""Provider abstraction — the Day 4 AI-injection seam.

Services depend on this protocol rather than on a concrete vendor client, so a
shared provider (DeepSeek/DeepRelay or any OpenAI-compatible service) can be
registered in ``app.state.ai_provider`` without touching the route layer.

No implementation exists yet, and this module performs no network calls.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol, runtime_checkable

from app.schemas.documentation import DocumentationRequest
from app.schemas.porting import CodePortingRequest
from app.schemas.testing import TestGenerationRequest


@dataclass(frozen=True, slots=True)
class GenerationResult:
    """Provider-neutral result of a generation operation."""

    generated_code: str
    explanation: str | None = None
    warnings: tuple[str, ...] = ()


@runtime_checkable
class AIProvider(Protocol):
    """Contract a future provider implementation must satisfy."""

    async def generate_documentation(
        self, request: DocumentationRequest
    ) -> GenerationResult: ...

    async def generate_tests(
        self, request: TestGenerationRequest
    ) -> GenerationResult: ...

    async def port_code(self, request: CodePortingRequest) -> GenerationResult: ...
