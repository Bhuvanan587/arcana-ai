"""Illuminate — documentation generation service."""

from __future__ import annotations

from app.core.domain import (
    documentation_styles_for,
    is_documentation_style_supported,
)
from app.core.exceptions import UnsupportedDocumentationStyleError
from app.schemas.common import OperationId, OperationResponse
from app.schemas.documentation import DocumentationRequest
from app.services.base import BaseOperationService


class DocumentationService(BaseOperationService):
    """Turn source code into documented source code.

    The provider is optional by design: until one is wired the service reports
    the operation as not implemented instead of returning invented output.
    """

    operation = OperationId.DOCUMENTATION
    display_name = "Documentation generation"

    async def generate(self, request: DocumentationRequest) -> OperationResponse:
        self._validate(request)
        provider = self._require_provider()
        result = await provider.generate_documentation(request)
        return self._build_response(result)

    @staticmethod
    def _validate(request: DocumentationRequest) -> None:
        """Defense in depth for direct service use outside FastAPI."""
        if is_documentation_style_supported(
            request.source_language, request.documentation_style
        ):
            return
        raise UnsupportedDocumentationStyleError(
            style=request.documentation_style.value,
            language=request.source_language.value,
            supported=[
                style.value
                for style in documentation_styles_for(request.source_language)
            ],
        )
