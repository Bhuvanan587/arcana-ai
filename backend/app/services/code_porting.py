"""Transmute — code porting service."""

from __future__ import annotations

from app.core.exceptions import IdenticalLanguagesError
from app.schemas.common import OperationId, OperationResponse
from app.schemas.porting import CodePortingRequest
from app.services.base import BaseOperationService


class CodePortingService(BaseOperationService):
    """Port source code from one supported language into another."""

    operation = OperationId.PORTING
    display_name = "Code porting"

    async def generate(self, request: CodePortingRequest) -> OperationResponse:
        self._validate(request)
        provider = self._require_provider()
        result = await provider.port_code(request)
        return self._build_response(result)

    @staticmethod
    def _validate(request: CodePortingRequest) -> None:
        """Defense in depth for direct service use outside FastAPI."""
        if request.source_language is request.target_language:
            raise IdenticalLanguagesError(language=request.source_language.value)
