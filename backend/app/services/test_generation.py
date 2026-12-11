"""Prove — test generation service."""

from __future__ import annotations

from app.core.domain import is_test_framework_supported, test_frameworks_for
from app.core.exceptions import IncompatibleTestFrameworkError
from app.schemas.common import OperationId, OperationResponse
from app.schemas.testing import TestGenerationRequest
from app.services.base import BaseOperationService


class TestGenerationService(BaseOperationService):
    """Produce a test suite for the supplied source code."""

    operation = OperationId.TESTS
    display_name = "Test generation"

    async def generate(self, request: TestGenerationRequest) -> OperationResponse:
        self._validate(request)
        provider = self._require_provider()
        result = await provider.generate_tests(request)
        return self._build_response(result)

    @staticmethod
    def _validate(request: TestGenerationRequest) -> None:
        """Defense in depth for direct service use outside FastAPI."""
        if is_test_framework_supported(
            request.source_language, request.testing_framework
        ):
            return
        raise IncompatibleTestFrameworkError(
            framework=request.testing_framework.value,
            language=request.source_language.value,
            supported=[
                framework.value
                for framework in test_frameworks_for(request.source_language)
            ],
        )
