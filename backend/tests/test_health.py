"""Health endpoint and CORS contract tests."""

from __future__ import annotations

from fastapi.testclient import TestClient

HEALTH_URL = "/api/v1/health"
FRONTEND_ORIGIN = "http://localhost:5173"
UNKNOWN_ORIGIN = "http://localhost:9999"


def test_health_returns_service_metadata(client: TestClient) -> None:
    response = client.get(HEALTH_URL)

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"]
    assert payload["version"]
    assert payload["api_version"] == "v1"
    assert payload["debug"] is False
    assert payload["max_source_code_length"] > 0
    assert response.headers["X-Request-ID"]


def test_health_request_id_is_unique_per_request(client: TestClient) -> None:
    first = client.get(HEALTH_URL).headers["X-Request-ID"]
    second = client.get(HEALTH_URL).headers["X-Request-ID"]

    assert first != second


def test_health_lists_the_supported_languages(client: TestClient) -> None:
    payload = client.get(HEALTH_URL).json()

    assert payload["supported_languages"] == [
        "python",
        "javascript",
        "typescript",
        "java",
        "cpp",
        "go",
    ]


def test_health_marks_every_operation_as_not_implemented(client: TestClient) -> None:
    payload = client.get(HEALTH_URL).json()

    assert payload["operations"] == {
        "documentation": "not_implemented",
        "tests": "not_implemented",
        "porting": "not_implemented",
    }


def test_preflight_allows_the_local_frontend(client: TestClient) -> None:
    response = client.options(
        HEALTH_URL,
        headers={
            "Origin": FRONTEND_ORIGIN,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == FRONTEND_ORIGIN
    assert "POST" in response.headers["access-control-allow-methods"]


def test_simple_request_from_the_frontend_receives_cors_headers(
    client: TestClient,
) -> None:
    response = client.get(HEALTH_URL, headers={"Origin": FRONTEND_ORIGIN})

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == FRONTEND_ORIGIN
    assert response.headers["access-control-expose-headers"] == "X-Request-ID"


def test_unknown_origin_does_not_receive_cors_headers(client: TestClient) -> None:
    response = client.get(HEALTH_URL, headers={"Origin": UNKNOWN_ORIGIN})

    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers


def test_cors_headers_are_present_on_validation_errors(client: TestClient) -> None:
    response = client.post(
        "/api/v1/document", json={}, headers={"Origin": FRONTEND_ORIGIN}
    )

    assert response.status_code == 422
    assert response.headers["access-control-allow-origin"] == FRONTEND_ORIGIN
