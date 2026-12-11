"""Illuminate endpoint tests: ``POST /api/v1/document``."""

from __future__ import annotations

from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.api.dependencies import get_documentation_service
from app.schemas.documentation import DocumentationRequest
from app.services.documentation import DocumentationService
from app.services.provider import GenerationResult

DOCUMENT_URL = "/api/v1/document"


def documentation_payload(**overrides: Any) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "source_code": "def add(a: int, b: int) -> int:\n    return a + b\n",
        "source_language": "python",
        "documentation_style": "google",
        "documentation_level": "detailed",
    }
    payload.update(overrides)
    return payload


class _StubProvider:
    """Minimal provider used to prove the injection seam (no AI involved)."""

    async def generate_documentation(
        self, request: DocumentationRequest
    ) -> GenerationResult:
        return GenerationResult(
            generated_code=f'"""Documented {request.source_language.value}."""',
            explanation="Stub documentation for the injection test.",
            warnings=("stub warning",),
        )


def test_valid_request_reaches_the_service_and_returns_501(
    client: TestClient,
) -> None:
    response = client.post(DOCUMENT_URL, json=documentation_payload())

    assert response.status_code == 501
    error = response.json()["error"]
    assert error["code"] == "operation_not_implemented"
    assert "documentation" in error["message"].lower()
    assert error["details"] == []
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_frontend_camel_case_payload_is_accepted(client: TestClient) -> None:
    response = client.post(
        DOCUMENT_URL,
        json={
            "sourceCode": "def add(a, b):\n    return a + b\n",
            "sourceLanguageId": "python",
            "documentationStyle": "numpy",
            "documentationLevel": "minimal",
        },
    )

    assert response.status_code == 501
    assert response.json()["error"]["code"] == "operation_not_implemented"


@pytest.mark.parametrize("style", ["standard", "google", "numpy"])
def test_python_accepts_every_compatible_style(
    client: TestClient, style: str
) -> None:
    response = client.post(
        DOCUMENT_URL, json=documentation_payload(documentation_style=style)
    )

    assert response.status_code == 501


@pytest.mark.parametrize("language", ["javascript", "typescript"])
def test_jsdoc_is_accepted_for_javascript_and_typescript(
    client: TestClient, language: str
) -> None:
    response = client.post(
        DOCUMENT_URL,
        json=documentation_payload(
            source_language=language, documentation_style="jsdoc"
        ),
    )

    assert response.status_code == 501


@pytest.mark.parametrize("language", ["rust", "cobol", "", 42])
def test_invalid_source_language_is_rejected(
    client: TestClient, language: object
) -> None:
    response = client.post(
        DOCUMENT_URL, json=documentation_payload(source_language=language)
    )

    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert any(
        detail["field"] == "source_language" for detail in error["details"]
    )


@pytest.mark.parametrize("style", ["doxygen", "", "asymptotic"])
def test_invalid_documentation_style_is_rejected(
    client: TestClient, style: str
) -> None:
    response = client.post(
        DOCUMENT_URL, json=documentation_payload(documentation_style=style)
    )

    assert response.status_code == 422
    error = response.json()["error"]
    assert error["details"][0]["field"] == "documentation_style"


@pytest.mark.parametrize("level", ["exhaustive", "verbose", ""])
def test_invalid_documentation_level_is_rejected(
    client: TestClient, level: str
) -> None:
    response = client.post(
        DOCUMENT_URL, json=documentation_payload(documentation_level=level)
    )

    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"] == "documentation_level"


def test_style_must_be_applicable_to_the_language(client: TestClient) -> None:
    response = client.post(
        DOCUMENT_URL,
        json=documentation_payload(
            source_language="java", documentation_style="jsdoc"
        ),
    )

    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    detail = error["details"][0]
    assert detail["field"] == "request"
    assert "Supported styles" in detail["message"]


@pytest.mark.parametrize("source", ["", "   ", "\n\t  \n"])
def test_empty_source_code_is_rejected(client: TestClient, source: str) -> None:
    response = client.post(
        DOCUMENT_URL, json=documentation_payload(source_code=source)
    )

    assert response.status_code == 422
    detail = response.json()["error"]["details"][0]
    assert detail["field"] == "source_code"
    assert detail["type"] == "source_code_empty"
    assert detail["message"] == "Source code must not be empty."


def test_missing_required_field_is_rejected(client: TestClient) -> None:
    payload = documentation_payload()
    payload.pop("documentation_style")

    response = client.post(DOCUMENT_URL, json=payload)

    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"] == "documentation_style"


def test_unknown_fields_are_rejected(client: TestClient) -> None:
    response = client.post(
        DOCUMENT_URL, json=documentation_payload(unexpected_field="value")
    )

    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"] == "unexpected_field"


def test_source_code_size_limit_is_enforced(client: TestClient) -> None:
    from app.core.config import get_settings

    limit = get_settings().max_source_code_length
    oversized = "x" * (limit + 1)

    response = client.post(
        DOCUMENT_URL, json=documentation_payload(source_code=oversized)
    )

    assert response.status_code == 422
    detail = response.json()["error"]["details"][0]
    assert detail["field"] == "source_code"
    assert detail["type"] == "source_code_too_large"
    assert str(limit) in detail["message"]


def test_oversized_request_body_is_rejected_before_parsing(
    client: TestClient,
) -> None:
    from app.core.config import get_settings

    body_cap = get_settings().max_request_body_bytes

    response = client.post(
        DOCUMENT_URL,
        content="x" * (body_cap + 1),
        headers={"Content-Type": "application/json"},
    )

    assert response.status_code == 413
    error = response.json()["error"]
    assert error["code"] == "payload_too_large"
    assert response.headers["X-Request-ID"] == error["request_id"]


def test_route_uses_an_injected_provider_without_changing(
    app: Any, client: TestClient
) -> None:
    app.dependency_overrides[get_documentation_service] = lambda: (
        DocumentationService(provider=_StubProvider())
    )

    try:
        response = client.post(DOCUMENT_URL, json=documentation_payload())
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "completed"
    assert body["operation"] == "documentation"
    assert body["generated_code"].startswith('"""Documented python')
    assert body["warnings"] == ["stub warning"]
