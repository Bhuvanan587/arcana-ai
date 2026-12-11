"""Transmute endpoint: ``POST /api/v1/port``."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.dependencies import get_code_porting_service
from app.schemas.common import ErrorResponse, OperationResponse
from app.schemas.porting import CodePortingRequest
from app.services.code_porting import CodePortingService

router = APIRouter(tags=["transmute"])

_VALIDATION_RESPONSE = {
    "model": ErrorResponse,
    "description": "The request payload failed validation.",
}
_NOT_IMPLEMENTED_RESPONSE = {
    "model": ErrorResponse,
    "description": (
        "The request is valid but code porting has no AI provider in this phase."
    ),
}


@router.post(
    "/port",
    response_model=OperationResponse,
    summary="Port code (Transmute)",
    description=(
        "Validates a porting request (both languages supported and distinct) "
        "and delegates it to the code porting service. Valid requests return "
        "HTTP 501 until an AI provider is integrated; no translated code is "
        "fabricated."
    ),
    responses={422: _VALIDATION_RESPONSE, 501: _NOT_IMPLEMENTED_RESPONSE},
)
async def port_code(
    payload: CodePortingRequest,
    service: CodePortingService = Depends(get_code_porting_service),
) -> OperationResponse:
    """Validate the payload and delegate to the code porting service."""
    return await service.generate(payload)
