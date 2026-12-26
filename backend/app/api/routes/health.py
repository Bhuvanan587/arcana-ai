"""Health and capability metadata endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from fastapi import APIRouter, Depends, Request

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
        "implementation status of each operation. Operations report "
        "'completed' when an AI provider is configured and 'not_implemented' "
        "when the deployment is unconfigured."
    ),
)
async def health(
    request: Request, settings: Settings = Depends(get_settings)
) -> HealthResponse:
    provider = getattr(request.app.state, "ai_provider", None)
    operation_status = (
        OperationStatus.COMPLETED
        if provider is not None
        else OperationStatus.NOT_IMPLEMENTED
    )

    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        api_version="v1",
        debug=settings.debug,
        supported_languages=supported_language_values(),
        operations={
            operation.value: operation_status for operation in OperationId
        },
        max_source_code_length=settings.max_source_code_length,
    )
