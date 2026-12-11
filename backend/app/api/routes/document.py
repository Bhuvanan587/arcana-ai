"""Illuminate endpoint: ``POST /api/v1/document``."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.dependencies import get_documentation_service
from app.schemas.common import ErrorResponse, OperationResponse
from app.schemas.documentation import DocumentationRequest
from app.services.documentation import DocumentationService

router = APIRouter(tags=["illuminate"])

_VALIDATION_RESPONSE = {
    "model": ErrorResponse,
    "description": "The request payload failed validation.",
}
_NOT_IMPLEMENTED_RESPONSE = {
    "model": ErrorResponse,
    "description": (
        "The request is valid but documentation generation has no AI provider "
        "in this phase."
    ),
}


@router.post(
    "/document",
    response_model=OperationResponse,
    summary="Generate documentation (Illuminate)",
    description=(
        "Validates a documentation request and delegates it to the "
        "documentation service. AI processing is not implemented in this "
        "phase, so valid requests return HTTP 501 with a structured error "
        "envelope instead of fabricated code."
    ),
    responses={422: _VALIDATION_RESPONSE, 501: _NOT_IMPLEMENTED_RESPONSE},
)
async def document_code(
    payload: DocumentationRequest,
    service: DocumentationService = Depends(get_documentation_service),
) -> OperationResponse:
    """Validate the payload and delegate to the documentation service."""
    return await service.generate(payload)
