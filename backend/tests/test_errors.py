"""Error envelope, correlation id and internal-error safety tests."""

from __future__ import annotations

from typing import Any

from fastapi.testclient import TestClient

from app.api.dependencies import get_documentation_service


def _valid_documentation_payload() -> dict[str, Any]:
    return {
        "source_code": "def add(a: int, b: int) -> int:\n    return a + b\n",
        "source_language": "python",
        "documentation_style": "google",
        "documentation_level": "detailed",
    }


def test_validation_error_uses_the_shared_envelope(client: TestClient) -> None:
    response = client.post("/api/v1/document", json={})

    assert response.status_code == 422
    body = response.json()
    assert set(body) == {"error"}
    error = body["error"]
    assert set(error) == {"code", "message", "request_id", "details"}
    assert error["code"] == "validation_error"
    assert error["message"] == "Request validation failed."
    assert error["details"]
    assert set(error["details"][0]) == {"field", "message", "type"}
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_not_implemented_uses_the_shared_envelope(client: TestClient) -> None:
    response = client.post(
        "/api/v1/document", json=_valid_documentation_payload()
    )

    assert response.status_code == 501
    error = response.json()["error"]
    assert error["code"] == "operation_not_implemented"
    assert error["details"] == []
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_unknown_route_returns_a_structured_404(client: TestClient) -> None:
    response = client.get("/api/v1/unknown")

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_wrong_method_returns_a_structured_405(client: TestClient) -> None:
    response = client.get("/api/v1/document")

    assert response.status_code == 405
    assert response.json()["error"]["code"] == "method_not_allowed"


def test_malformed_json_returns_a_structured_422(client: TestClient) -> None:
    response = client.post(
        "/api/v1/document",
        content="{not valid json",
        headers={"Content-Type": "application/json"},
    )

    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert error["details"][0]["field"] == "request"
    assert error["details"][0]["type"] == "json_invalid"


def test_validation_errors_never_echo_the_source_code(client: TestClient) -> None:
    secret = "SECRET_TOKEN = 'do-not-leak-me'"
    response = client.post(
        "/api/v1/document",
        json={
            "source_code": secret,
            "source_language": "python",
            "documentation_style": "doxygen",
            "documentation_level": "detailed",
        },
    )

    assert response.status_code == 422
    assert "do-not-leak-me" not in response.text


def test_unexpected_errors_do_not_leak_internal_details(
    app: Any, client_without_server_exceptions: TestClient
) -> None:
    def _explode() -> None:
        raise RuntimeError("super-secret internal failure")

    app.dependency_overrides[get_documentation_service] = _explode

    try:
        response = client_without_server_exceptions.post(
            "/api/v1/document", json=_valid_documentation_payload()
        )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 500
    error = response.json()["error"]
    assert error["code"] == "internal_error"
    assert "super-secret" not in response.text
    assert "RuntimeError" not in response.text
    assert "Traceback" not in response.text


def test_model_level_validation_messages_are_clean(client: TestClient) -> None:
    response = client.post(
        "/api/v1/port",
        json={
            "source_code": "package main\n",
            "source_language": "go",
            "target_language": "go",
        },
    )

    assert response.status_code == 422
    message = response.json()["error"]["details"][0]["message"]
    assert message.startswith("Source and target languages must differ")
    assert "Value error" not in message


def test_requests_without_a_body_get_field_level_details(
    client: TestClient,
) -> None:
    response = client.post("/api/v1/tests")

    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert error["details"]
