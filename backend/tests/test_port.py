"""Transmute endpoint tests: ``POST /api/v1/port``."""

from __future__ import annotations

from typing import Any

import pytest
from fastapi.testclient import TestClient

PORT_URL = "/api/v1/port"


def port_payload(**overrides: Any) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "source_code": "def add(a: int, b: int) -> int:\n    return a + b\n",
        "source_language": "python",
        "target_language": "go",
    }
    payload.update(overrides)
    return payload


@pytest.mark.parametrize(
    ("source", "target"),
    [
        ("python", "javascript"),
        ("javascript", "typescript"),
        ("typescript", "go"),
        ("java", "cpp"),
        ("cpp", "python"),
        ("go", "java"),
    ],
)
def test_distinct_supported_languages_are_accepted(
    client: TestClient, source: str, target: str
) -> None:
    response = client.post(
        PORT_URL,
        json=port_payload(source_language=source, target_language=target),
    )

    assert response.status_code == 501
    error = response.json()["error"]
    assert error["code"] == "operation_not_implemented"
    assert "porting" in error["message"].lower()


@pytest.mark.parametrize("language", ["python", "javascript", "cpp", "go"])
def test_identical_source_and_target_are_rejected(
    client: TestClient, language: str
) -> None:
    response = client.post(
        PORT_URL,
        json=port_payload(
            source_language=language, target_language=language
        ),
    )

    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    detail = error["details"][0]
    assert detail["field"] == "request"
    assert "must differ" in detail["message"]


@pytest.mark.parametrize(
    ("source", "target", "field"),
    [
        ("python", "rust", "target_language"),
        ("ruby", "go", "source_language"),
        ("python", "solidity", "target_language"),
    ],
)
def test_unsupported_languages_are_rejected(
    client: TestClient, source: str, target: str, field: str
) -> None:
    response = client.post(
        PORT_URL,
        json=port_payload(source_language=source, target_language=target),
    )

    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert any(detail["field"] == field for detail in error["details"])


def test_frontend_camel_case_payload_is_accepted(client: TestClient) -> None:
    response = client.post(
        PORT_URL,
        json={
            "sourceCode": "const add = (a, b) => a + b;\n",
            "sourceLanguageId": "javascript",
            "targetLanguageId": "typescript",
        },
    )

    assert response.status_code == 501


def test_language_aliases_are_normalised(client: TestClient) -> None:
    response = client.post(
        PORT_URL,
        json=port_payload(source_language="PYTHON", target_language="C++"),
    )

    assert response.status_code == 501


def test_empty_source_code_is_rejected(client: TestClient) -> None:
    response = client.post(PORT_URL, json=port_payload(source_code="\n\n"))

    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"] == "source_code"


def test_missing_target_language_is_rejected(client: TestClient) -> None:
    payload = port_payload()
    payload.pop("target_language")

    response = client.post(PORT_URL, json=payload)

    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"] == "target_language"
