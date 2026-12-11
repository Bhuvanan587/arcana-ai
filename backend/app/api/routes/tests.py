"""Prove endpoint: ``POST /api/v1/tests``."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.dependencies import get_test_generation_service
from app.schemas.common import ErrorResponse, OperationResponse
from app.schemas.testing import TestGenerationRequest
from app.services.test_generation import TestGenerationService

router = APIRouter(tags=["prove"])

_VALIDATION_RESPONSE = {
    "model": ErrorResponse,
    "description": "The request payload failed validation.",
}
_NOT_IMPLEMENTED_RESPONSE = {
    "model": ErrorResponse,
    "description": (
        "The request is valid but test generation has no AI provider in this "
        "phase."
    ),
}


@router.post(
    "/tests",
    response_model=OperationResponse,
    summary="Generate tests (Prove)",
    description=(
        "Validates a test-generation request (framework compatibility and "
        "coverage preferences) and delegates it to the test generation "
        "service. Valid requests return HTTP 501 until an AI provider is "
        "integrated; no fake tests are produced."
    ),
    responses={422: _VALIDATION_RESPONSE, 501: _NOT_IMPLEMENTED_RESPONSE},
)
async def generate_tests(
    payload: TestGenerationRequest,
    service: TestGenerationService = Depends(get_test_generation_service),
) -> OperationResponse:
    """Validate the payload and delegate to the test generation service."""
    return await service.generate(payload)
