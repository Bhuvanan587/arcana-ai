"""Provider adapter tests — mocked HTTP transport, no network, no paid calls."""

from __future__ import annotations

import asyncio
import json

import httpx

from app.core.domain import (
    DocumentationLevel,
    DocumentationStyle,
    Language,
)
from app.schemas.documentation import DocumentationRequest
from app.services.providers.errors import (
    ProviderAuthenticationError,
    ProviderContentFilteredError,
    ProviderEmptyResponseError,
    ProviderRateLimitError,
    ProviderResponseError,
    ProviderTimeoutError,
    ProviderUpstreamError,
)
from app.services.providers.openai_compatible import (
    OpenAICompatibleProvider,
    ProviderConfig,
)

BASE_URL = "https://provider.test/v1"
API_KEY = "sk-canary-do-not-log-me"
MODEL = "deeprelay/deepseek-v4.1-flash"


def _config(**overrides: object) -> ProviderConfig:
    values: dict[str, object] = {
        "name": "deeprelay",
        "base_url": BASE_URL,
        "model": MODEL,
        "api_key": API_KEY,
        "timeout": 30.0,
    }
    values.update(overrides)
    return ProviderConfig(**values)  # type: ignore[arg-type]


def _documentation_request() -> DocumentationRequest:
    return DocumentationRequest(
        source_code="def add(a: int, b: int) -> int:\n    return a + b\n",
        source_language=Language.PYTHON,
        documentation_style=DocumentationStyle.GOOGLE,
        documentation_level=DocumentationLevel.DETAILED,
    )


def _completion_body(
    content: str | None,
    *,
    finish_reason: str = "stop",
    refusal: str | None = None,
) -> dict[str, object]:
    message: dict[str, object] = {"role": "assistant", "content": content}
    if refusal is not None:
        message["refusal"] = refusal
    return {
        "id": "chatcmpl-test",
        "object": "chat.completion",
        "model": MODEL,
        "choices": [
            {"index": 0, "message": message, "finish_reason": finish_reason}
        ],
        "usage": {"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15},
    }


def _provider(handler, **config_overrides: object) -> OpenAICompatibleProvider:
    transport = httpx.MockTransport(handler)
    return OpenAICompatibleProvider(_config(**config_overrides), transport=transport)


def _run(provider: OpenAICompatibleProvider, request=None):
    request = request or _documentation_request()
    return asyncio.run(provider.generate_documentation(request))


# --------------------------------------------------------------------------- #
# Request shape and success path
# --------------------------------------------------------------------------- #


def test_successful_completion_returns_structured_result() -> None:
    captured: dict[str, object] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured["url"] = str(request.url)
        captured["authorization"] = request.headers.get("authorization")
        captured["body"] = json.loads(request.content.decode())
        return httpx.Response(
            200,
            json=_completion_body(
                json.dumps(
                    {
                        "code": "def add(a: int, b: int) -> int:\n    return a + b\n",
                        "explanation": "Documented the add function.",
                        "warnings": [],
                    }
                )
            ),
        )

    provider = _provider(handler)
    result = _run(provider)
    asyncio.run(provider.aclose())

    assert result.generated_code.startswith("def add")
    assert result.explanation == "Documented the add function."
    assert result.warnings == ()

    # The adapter must talk to the OpenAI-compatible chat completions path.
    assert captured["url"] == f"{BASE_URL}/chat/completions"
    assert captured["authorization"] == f"Bearer {API_KEY}"

    body = captured["body"]
    assert body["model"] == MODEL
    assert body["stream"] is False
    assert body["max_completion_tokens"] == 8192
    assert body["temperature"] == 0.2
    assert [m["role"] for m in body["messages"]] == ["system", "user"]
    # The source code reaches the model inside the user prompt.
    assert "def add(a: int, b: int)" in body["messages"][1]["content"]


def test_generation_parameters_are_forwarded() -> None:
    captured: dict[str, object] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured["body"] = json.loads(request.content.decode())
        return httpx.Response(200, json=_completion_body('{"code": "x = 1"}'))

    provider = _provider(
        handler,
        top_p=0.9,
        reasoning_effort="low",
        max_output_tokens=2048,
        temperature=0.0,
    )
    _run(provider)
    asyncio.run(provider.aclose())

    body = captured["body"]
    assert body["top_p"] == 0.9
    assert body["reasoning_effort"] == "low"
    assert body["max_completion_tokens"] == 2048
    assert body["temperature"] == 0.0


def test_plain_code_response_is_accepted_without_an_envelope() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200, json=_completion_body("def add(a, b):\n    return a + b")
        )

    provider = _provider(handler)
    result = _run(provider)
    asyncio.run(provider.aclose())

    assert result.generated_code == "def add(a, b):\n    return a + b"
    assert result.explanation is None
    assert result.warnings == ()


def test_markdown_fenced_code_is_unwrapped() -> None:
    fenced = "```python\ndef add(a, b):\n    return a + b\n```"

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=_completion_body(fenced))

    provider = _provider(handler)
    result = _run(provider)
    asyncio.run(provider.aclose())

    assert result.generated_code == "def add(a, b):\n    return a + b"


def test_envelope_with_surrounding_prose_is_recovered() -> None:
    content = (
        "Here you go:\n"
        '{"code": "print(1)", "explanation": "ok", "warnings": ["assumed x"]}\n'
        "Done."
    )

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=_completion_body(content))

    provider = _provider(handler)
    result = _run(provider)
    asyncio.run(provider.aclose())

    assert result.generated_code == "print(1)"
    assert result.warnings == ("assumed x",)


def test_truncated_output_returns_partial_code_with_a_warning() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json=_completion_body('{"code": "def partial():', finish_reason="length"),
        )

    provider = _provider(handler)
    result = _run(provider)
    asyncio.run(provider.aclose())

    # The partial payload is still returned, but never silently presented as
    # complete: a truncation warning accompanies it.
    assert result.generated_code
    assert any("token limit" in warning for warning in result.warnings)


# --------------------------------------------------------------------------- #
# Empty, malformed and refused responses
# --------------------------------------------------------------------------- #


def _expect_error(handler, error_type):
    """Run a request against a mocked handler and return the raised error."""
    provider = _provider(handler)
    try:
        try:
            _run(provider)
        except error_type as exc:
            return exc
        raise AssertionError(f"expected {error_type.__name__}")
    finally:
        asyncio.run(provider.aclose())


def test_empty_content_is_rejected() -> None:
    exc = _expect_error(
        lambda request: httpx.Response(200, json=_completion_body("   \n  ")),
        ProviderEmptyResponseError,
    )
    assert exc.status_code == 502
    assert exc.code == "provider_empty_response"


def test_null_content_is_rejected() -> None:
    _expect_error(
        lambda request: httpx.Response(200, json=_completion_body(None)),
        ProviderEmptyResponseError,
    )


def test_envelope_with_empty_code_is_rejected() -> None:
    _expect_error(
        lambda request: httpx.Response(
            200, json=_completion_body('{"code": "   "}')
        ),
        ProviderEmptyResponseError,
    )


def test_malformed_json_body_is_rejected() -> None:
    exc = _expect_error(
        lambda request: httpx.Response(
            200,
            content=b"this is not json",
            headers={"Content-Type": "application/json"},
        ),
        ProviderResponseError,
    )
    assert exc.status_code == 502


def test_missing_choices_is_rejected() -> None:
    _expect_error(
        lambda request: httpx.Response(200, json={"object": "chat.completion"}),
        ProviderResponseError,
    )


def test_refusal_is_reported_as_content_filtered() -> None:
    exc = _expect_error(
        lambda request: httpx.Response(
            200,
            json=_completion_body(None, refusal="I can't help with that."),
        ),
        ProviderContentFilteredError,
    )
    assert exc.status_code == 502
    assert exc.code == "provider_content_filtered"


# --------------------------------------------------------------------------- #
# Upstream failures
# --------------------------------------------------------------------------- #


def test_authentication_failure_is_mapped_without_leaking_the_key() -> None:
    exc = _expect_error(
        lambda request: httpx.Response(
            401, json={"error": {"message": "unauthorized"}}
        ),
        ProviderAuthenticationError,
    )
    assert exc.status_code == 502
    assert exc.code == "provider_authentication_failed"
    # The configured credential must never appear in a message.
    assert API_KEY not in exc.message


def test_rate_limit_is_mapped_to_429() -> None:
    exc = _expect_error(
        lambda request: httpx.Response(
            429,
            json={"code": "rate_limited", "status": 429},
            headers={"Retry-After": "1"},
        ),
        ProviderRateLimitError,
    )
    assert exc.status_code == 429
    assert exc.code == "provider_rate_limited"


def test_upstream_server_error_is_mapped_to_502() -> None:
    exc = _expect_error(
        lambda request: httpx.Response(
            503, json={"error": {"code": "upstream_unavailable"}}
        ),
        ProviderUpstreamError,
    )
    assert exc.status_code == 502
    assert exc.code == "provider_upstream_error"


def test_timeout_is_mapped_to_504() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("upstream timed out", request=request)

    exc = _expect_error(handler, ProviderTimeoutError)
    assert exc.status_code == 504
    assert exc.code == "provider_timeout"


def test_connection_failure_is_mapped_to_502() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("connection refused", request=request)

    exc = _expect_error(handler, ProviderUpstreamError)
    assert exc.status_code == 502


def test_api_key_never_appears_in_the_config_repr() -> None:
    assert API_KEY not in repr(_config())
