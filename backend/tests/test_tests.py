"""Prove endpoint tests: ``POST /api/v1/tests``."""

from __future__ import annotations

from typing import Any

import pytest
from fastapi.testclient import TestClient

TESTS_URL = "/api/v1/tests"


def build_tests_payload(**overrides: Any) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "source_code": "def add(a: int, b: int) -> int:\n    return a + b\n",
        "source_language": "python",
        "testing_framework": "pytest",
        "test_preferences": ["basic"],
    }
    payload.update(overrides)
    return payload


@pytest.mark.parametrize(
    ("language", "framework"),
    [
        ("python", "pytest"),
        ("python", "unittest"),
        ("javascript", "jest"),
        ("javascript", "vitest"),
        ("typescript", "jest"),
        ("typescript", "vitest"),
        ("java", "junit"),
        ("cpp", "googletest"),
        ("cpp", "catch2"),
        ("go", "go-test"),
    ],
)
def test_supported_language_framework_pairs_are_accepted(
    client: TestClient, language: str, framework: str
) -> None:
    response = client.post(
        TESTS_URL,
        json=build_tests_payload(
            source_language=language, testing_framework=framework
        ),
    )

    assert response.status_code == 501
    error = response.json()["error"]
    assert error["code"] == "operation_not_implemented"
    assert "test generation" in error["message"].lower()


@pytest.mark.parametrize(
    ("language", "framework"),
    [
        ("python", "jest"),
        ("python", "junit"),
        ("javascript", "pytest"),
        ("typescript", "junit"),
        ("java", "googletest"),
        ("cpp", "vitest"),
        ("go", "pytest"),
    ],
)
def test_incompatible_language_framework_pairs_are_rejected(
    client: TestClient, language: str, framework: str
) -> None:
    response = client.post(
        TESTS_URL,
        json=build_tests_payload(
            source_language=language, testing_framework=framework
        ),
    )

    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    detail = error["details"][0]
    assert detail["field"] == "request"
    assert "Supported frameworks" in detail["message"]


@pytest.mark.parametrize("framework", ["mocha", "rspec", "", "go test runner"])
def test_unknown_testing_framework_is_rejected(
    client: TestClient, framework: str
) -> None:
    response = client.post(
        TESTS_URL, json=build_tests_payload(testing_framework=framework)
    )

    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"] == "testing_framework"


@pytest.mark.parametrize(
    "preferences",
    [
        ["performance"],
        ["basic", "mutation"],
        [""],
        "basic",
    ],
)
def test_invalid_preferences_are_rejected(
    client: TestClient, preferences: object
) -> None:
    response = client.post(
        TESTS_URL, json=build_tests_payload(test_preferences=preferences)
    )

    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"].startswith(
        "test_preferences"
    )


def test_empty_preferences_are_rejected(client: TestClient) -> None:
    response = client.post(TESTS_URL, json=build_tests_payload(test_preferences=[]))

    assert response.status_code == 422
    detail = response.json()["error"]["details"][0]
    assert detail["field"] == "test_preferences"
    assert "at least 1 item" in detail["message"]


@pytest.mark.parametrize(
    "preferences",
    [
        ["basic", "edge_cases", "boundary_conditions", "invalid_inputs"],
        ["basic", "edge-cases", "boundary", "invalid-input"],
    ],
)
def test_both_preference_spellings_are_accepted(
    client: TestClient, preferences: list[str]
) -> None:
    response = client.post(
        TESTS_URL, json=build_tests_payload(test_preferences=preferences)
    )

    assert response.status_code == 501


def test_frontend_camel_case_payload_is_accepted(client: TestClient) -> None:
    response = client.post(
        TESTS_URL,
        json={
            "sourceCode": "package main\n\nfunc Add(a, b int) int { return a + b }\n",
            "sourceLanguageId": "go",
            "testFramework": "go-test",
            "testPreferences": ["basic", "edge-cases"],
        },
    )

    assert response.status_code == 501


def test_language_and_framework_aliases_are_normalised(
    client: TestClient,
) -> None:
    response = client.post(
        TESTS_URL,
        json=build_tests_payload(
            source_language="C++", testing_framework="Google Test"
        ),
    )

    assert response.status_code == 501


def test_source_code_is_still_required(client: TestClient) -> None:
    response = client.post(TESTS_URL, json=build_tests_payload(source_code="   "))

    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"] == "source_code"
