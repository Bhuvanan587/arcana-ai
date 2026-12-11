"""Health and capability metadata endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.domain import supported_language_values
from app.schemas.common import HealthResponse, OperationId, OperationStatus

router = APIRouter(tags=["system"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Service health and capability metadata",
    description=(
        "Reports liveness, the API version, the accepted languages and the "
        "implementation status of each operation."
    ),
)
async def health(settings: Settings = Depends(get_settings)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        api_version="v1",
        debug=settings.debug,
        supported_languages=supported_language_values(),
        operations={
            operation.value: OperationStatus.NOT_IMPLEMENTED
            for operation in OperationId
        },
        max_source_code_length=settings.max_source_code_length,
    )
