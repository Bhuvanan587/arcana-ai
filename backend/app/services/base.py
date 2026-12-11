"""Shared behaviour for the three operation services.

Services are intentionally independent of FastAPI: they accept validated
schema objects, enforce domain rules and return schema objects. They raise
``OperationNotImplementedError`` while no provider is registered, which the API
layer maps to HTTP 501 — never fabricated code.
"""

from __future__ import annotations

from typing import ClassVar

from app.core.exceptions import OperationNotImplementedError
from app.schemas.common import OperationId, OperationResponse, OperationStatus
from app.services.provider import AIProvider, GenerationResult


class BaseOperationService:
    """Collaborator shared by the documentation, testing and porting services."""

    operation: ClassVar[OperationId]
    display_name: ClassVar[str]

    def __init__(self, provider: AIProvider | None = None) -> None:
        self._provider = provider

    @property
    def provider(self) -> AIProvider | None:
        return self._provider

    def _require_provider(self) -> AIProvider:
        """Return the provider or fail with the canonical HTTP 501 error."""
        if self._provider is None:
            raise OperationNotImplementedError(self.display_name)
        return self._provider

    def _build_response(self, result: GenerationResult) -> OperationResponse:
        return OperationResponse(
            status=OperationStatus.COMPLETED,
            operation=self.operation,
            generated_code=result.generated_code,
            explanation=result.explanation
            or f"{self.display_name} completed successfully.",
            warnings=list(result.warnings),
        )
