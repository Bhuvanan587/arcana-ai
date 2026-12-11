"""Service-layer tests: domain guards, 501 behaviour and provider injection.

No network calls and no AI: the stub provider only proves the seam works.
"""

from __future__ import annotations

import asyncio
from typing import Any

import pytest

from app.core.domain import (
    DocumentationLevel,
    DocumentationStyle,
    Language,
    TestFramework as Framework,
    TestPreference as CoveragePreference,
)
from app.core.exceptions import (
    IdenticalLanguagesError,
    IncompatibleTestFrameworkError,
    OperationNotImplementedError,
    UnsupportedDocumentationStyleError,
)
from app.schemas.common import OperationId, OperationStatus
from app.schemas.documentation import DocumentationRequest
from app.schemas.porting import CodePortingRequest
from app.schemas.testing import TestGenerationRequest as ProveRequest
from app.services.code_porting import CodePortingService
from app.services.documentation import DocumentationService
from app.services.provider import GenerationResult
from app.services.test_generation import TestGenerationService as ProveService


class _StubProvider:
    """Deterministic stand-in for a future AI provider."""

    async def generate_documentation(
        self, request: DocumentationRequest
    ) -> GenerationResult:
        return GenerationResult(generated_code="# documented")

    async def generate_tests(
        self, request: ProveRequest
    ) -> GenerationResult:
        return GenerationResult(generated_code="def test_stub() -> None: ...")

    async def port_code(self, request: CodePortingRequest) -> GenerationResult:
        return GenerationResult(
            generated_code="package main", warnings=("manual review advised",)
        )


def _documentation_request(**overrides: Any) -> DocumentationRequest:
    values: dict[str, Any] = {
        "source_code": "print('hi')",
        "source_language": Language.PYTHON,
        "documentation_style": DocumentationStyle.GOOGLE,
        "documentation_level": DocumentationLevel.DETAILED,
    }
    values.update(overrides)
    return DocumentationRequest(**values)


def _test_request(**overrides: Any) -> ProveRequest:
    values: dict[str, Any] = {
        "source_code": "def add(a, b):\n    return a + b\n",
        "source_language": Language.PYTHON,
        "testing_framework": Framework.PYTEST,
        "test_preferences": [CoveragePreference.BASIC],
    }
    values.update(overrides)
    return ProveRequest(**values)


def _port_request(**overrides: Any) -> CodePortingRequest:
    values: dict[str, Any] = {
        "source_code": "def add(a, b):\n    return a + b\n",
        "source_language": Language.PYTHON,
        "target_language": Language.GO,
    }
    values.update(overrides)
    return CodePortingRequest(**values)


def test_documentation_service_reports_not_implemented() -> None:
    with pytest.raises(OperationNotImplementedError) as excinfo:
        asyncio.run(DocumentationService().generate(_documentation_request()))

    assert excinfo.value.status_code == 501
    assert excinfo.value.code == "operation_not_implemented"
    assert "Documentation generation" in excinfo.value.message


def test_test_generation_service_reports_not_implemented() -> None:
    with pytest.raises(OperationNotImplementedError):
        asyncio.run(ProveService().generate(_test_request()))


def test_code_porting_service_reports_not_implemented() -> None:
    with pytest.raises(OperationNotImplementedError):
        asyncio.run(CodePortingService().generate(_port_request()))


def test_documentation_service_guards_style_compatibility() -> None:
    request = DocumentationRequest.model_construct(
        source_code="print('hi')",
        source_language=Language.JAVA,
        documentation_style=DocumentationStyle.JSDOC,
        documentation_level=DocumentationLevel.MINIMAL,
    )

    with pytest.raises(UnsupportedDocumentationStyleError) as excinfo:
        asyncio.run(DocumentationService().generate(request))

    assert excinfo.value.status_code == 422
    assert "standard" in excinfo.value.message


def test_test_generation_service_guards_framework_compatibility() -> None:
    request = ProveRequest.model_construct(
        source_code="package main",
        source_language=Language.GO,
        testing_framework=Framework.PYTEST,
        test_preferences=[CoveragePreference.BASIC],
    )

    with pytest.raises(IncompatibleTestFrameworkError) as excinfo:
        asyncio.run(ProveService().generate(request))

    assert excinfo.value.status_code == 422
    assert "go-test" in excinfo.value.message


def test_code_porting_service_guards_identical_languages() -> None:
    request = CodePortingRequest.model_construct(
        source_code="print('hi')",
        source_language=Language.PYTHON,
        target_language=Language.PYTHON,
    )

    with pytest.raises(IdenticalLanguagesError) as excinfo:
        asyncio.run(CodePortingService().generate(request))

    assert excinfo.value.status_code == 422


def test_documentation_service_maps_a_provider_result() -> None:
    service = DocumentationService(provider=_StubProvider())

    response = asyncio.run(service.generate(_documentation_request()))

    assert response.status is OperationStatus.COMPLETED
    assert response.operation is OperationId.DOCUMENTATION
    assert response.generated_code == "# documented"
    assert response.warnings == []


def test_test_generation_service_maps_a_provider_result() -> None:
    service = ProveService(provider=_StubProvider())

    response = asyncio.run(service.generate(_test_request()))

    assert response.operation is OperationId.TESTS
    assert response.generated_code == "def test_stub() -> None: ..."


def test_code_porting_service_maps_warnings_from_the_provider() -> None:
    service = CodePortingService(provider=_StubProvider())

    response = asyncio.run(service.generate(_port_request()))

    assert response.operation is OperationId.PORTING
    assert response.warnings == ["manual review advised"]


def test_services_expose_the_injected_provider() -> None:
    provider = _StubProvider()

    assert DocumentationService(provider=provider).provider is provider
    assert ProveService().provider is None
