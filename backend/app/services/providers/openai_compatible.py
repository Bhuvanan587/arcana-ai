"""OpenAI-compatible chat-completions provider adapter.

This is the only module that knows how a vendor request is shaped. Operation
services see nothing but the ``AIProvider`` protocol, so DeepRelay/DeepSeek
today and any other OpenAI-compatible service tomorrow share one contract.

Design notes
------------
* One ``httpx.AsyncClient`` is created per registered provider and reused for
  every request; ``aclose`` releases it during application shutdown.
* Credentials are attached per request and never held in the client defaults,
  logged or echoed. Error messages never contain the API key or user source.
* Responses are parsed defensively: the model is asked for a JSON envelope
  (``code``/``explanation``/``warnings``) but a plain code answer is accepted
  too, so a well-behaved provider never needs a retry.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field

import httpx

from app.schemas.documentation import DocumentationRequest
from app.schemas.porting import CodePortingRequest
from app.schemas.testing import TestGenerationRequest
from app.services.prompts import (
    build_illuminate_prompt,
    build_prove_prompt,
    build_transmute_prompt,
)
from app.services.provider import GenerationResult
from app.services.providers.errors import (
    ProviderAuthenticationError,
    ProviderContentFilteredError,
    ProviderEmptyResponseError,
    ProviderRateLimitError,
    ProviderResponseError,
    ProviderTimeoutError,
    ProviderUpstreamError,
)

_FENCE_RE = re.compile(r"^```[A-Za-z0-9_+-]*[ \t]*\n?(.*?)\n?```\s*$", re.DOTALL)

_TRUNCATION_WARNING = (
    "The model stopped at the output token limit, so the generated code may be "
    "incomplete. Try a smaller input or raise the output token limit."
)


@dataclass(frozen=True, slots=True)
class ProviderConfig:
    """Everything needed to talk to an OpenAI-compatible chat endpoint."""

    name: str
    base_url: str
    model: str
    api_key: str = field(repr=False)
    timeout: float = 60.0
    max_output_tokens: int = 8192
    temperature: float | None = 0.2
    top_p: float | None = None
    reasoning_effort: str | None = None

    @property
    def chat_completions_url(self) -> str:
        return f"{self.base_url.rstrip('/')}/chat/completions"


class OpenAICompatibleProvider:
    """``AIProvider`` implementation for OpenAI-shaped chat completions."""

    def __init__(
        self,
        config: ProviderConfig,
        *,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._config = config
        # A single shared client: connections are pooled and reused across
        # requests instead of being opened per call.
        self._client = httpx.AsyncClient(
            timeout=httpx.Timeout(config.timeout),
            transport=transport,
        )

    # ------------------------------------------------------------------ #
    # AIProvider protocol
    # ------------------------------------------------------------------ #

    async def generate_documentation(
        self, request: DocumentationRequest
    ) -> GenerationResult:
        system, user = build_illuminate_prompt(request)
        return await self._complete(system, user)

    async def generate_tests(
        self, request: TestGenerationRequest
    ) -> GenerationResult:
        system, user = build_prove_prompt(request)
        return await self._complete(system, user)

    async def port_code(self, request: CodePortingRequest) -> GenerationResult:
        system, user = build_transmute_prompt(request)
        return await self._complete(system, user)

    # ------------------------------------------------------------------ #
    # Lifecycle
    # ------------------------------------------------------------------ #

    @property
    def config(self) -> ProviderConfig:
        return self._config

    async def aclose(self) -> None:
        """Release pooled HTTP connections (application shutdown)."""
        await self._client.aclose()

    # ------------------------------------------------------------------ #
    # Request assembly — vendor formatting stays in this module
    # ------------------------------------------------------------------ #

    def _build_payload(self, system_prompt: str, user_prompt: str) -> dict[str, object]:
        payload: dict[str, object] = {
            "model": self._config.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "stream": False,
            "max_completion_tokens": self._config.max_output_tokens,
        }
        if self._config.temperature is not None:
            payload["temperature"] = self._config.temperature
        if self._config.top_p is not None:
            payload["top_p"] = self._config.top_p
        if self._config.reasoning_effort:
            payload["reasoning_effort"] = self._config.reasoning_effort
        return payload

    def _request_headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self._config.api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

    # ------------------------------------------------------------------ #
    # Transport
    # ------------------------------------------------------------------ #

    async def _complete(self, system_prompt: str, user_prompt: str) -> GenerationResult:
        payload = self._build_payload(system_prompt, user_prompt)
        body = await self._post(payload)
        content, finish_reason = self._extract_content(body)
        return self._parse_result(content, finish_reason)

    async def _post(self, payload: dict[str, object]) -> object:
        try:
            response = await self._client.post(
                self._config.chat_completions_url,
                json=payload,
                headers=self._request_headers(),
            )
        except httpx.TimeoutException:
            raise ProviderTimeoutError() from None
        except httpx.HTTPError:
            raise ProviderUpstreamError(
                "The AI provider could not be reached."
            ) from None

        if response.status_code >= 400:
            self._raise_for_status(response.status_code)

        try:
            return response.json()
        except ValueError:
            raise ProviderResponseError(
                "The AI provider returned a response that was not valid JSON."
            ) from None

    @staticmethod
    def _raise_for_status(status_code: int) -> None:
        """Map an upstream HTTP status onto a client-safe provider error."""
        if status_code in (401, 403):
            raise ProviderAuthenticationError()
        if status_code == 429:
            raise ProviderRateLimitError()
        if status_code in (408, 504):
            raise ProviderTimeoutError()
        if status_code == 404:
            raise ProviderUpstreamError(
                "The AI provider could not find the configured model."
            )
        if status_code in (400, 422):
            raise ProviderUpstreamError(
                "The AI provider rejected the request parameters."
            )
        if status_code == 402:
            raise ProviderUpstreamError(
                "The AI provider account cannot cover this request."
            )
        if status_code >= 500:
            raise ProviderUpstreamError(
                "The AI provider is temporarily unavailable."
            )
        raise ProviderUpstreamError()

    # ------------------------------------------------------------------ #
    # Response parsing
    # ------------------------------------------------------------------ #

    @staticmethod
    def _extract_content(body: object) -> tuple[str, str | None]:
        """Read the first choice's message content, or fail safely."""
        if not isinstance(body, dict):
            raise ProviderResponseError()

        choices = body.get("choices")
        if not isinstance(choices, list) or not choices:
            raise ProviderResponseError()

        first = choices[0]
        if not isinstance(first, dict):
            raise ProviderResponseError()

        finish_reason = first.get("finish_reason")
        finish_reason = finish_reason if isinstance(finish_reason, str) else None

        message = first.get("message")
        if not isinstance(message, dict):
            raise ProviderResponseError()

        refusal = message.get("refusal")
        if isinstance(refusal, str) and refusal.strip():
            raise ProviderContentFilteredError()
        if finish_reason == "content_filter":
            raise ProviderContentFilteredError()

        content = message.get("content")
        if content is None:
            return "", finish_reason
        if not isinstance(content, str):
            raise ProviderResponseError()
        return content, finish_reason

    def _parse_result(self, content: str, finish_reason: str | None) -> GenerationResult:
        text = content.strip()
        if not text:
            raise ProviderEmptyResponseError()

        parsed = _try_parse_envelope(text)
        if parsed is not None:
            code, explanation, warnings = parsed
        else:
            code = _strip_code_fence(text)
            explanation = None
            warnings = []

        if not code.strip():
            raise ProviderEmptyResponseError()

        if finish_reason == "length":
            warnings = [*warnings, _TRUNCATION_WARNING]

        return GenerationResult(
            generated_code=code,
            explanation=explanation,
            warnings=tuple(warnings),
        )


def _strip_code_fence(text: str) -> str:
    """Remove a single surrounding markdown fence, if the model added one."""
    match = _FENCE_RE.match(text.strip())
    if match:
        return match.group(1).strip("\n")
    return text.strip()


def _try_parse_envelope(text: str) -> tuple[str, str | None, list[str]] | None:
    """Parse the requested ``{code, explanation, warnings}`` JSON envelope.

    Returns ``None`` when the payload is not that envelope, so callers can fall
    back to treating the answer as plain source code.
    """
    candidates = [text]
    stripped = _strip_code_fence(text)
    if stripped != text:
        candidates.append(stripped)

    start, end = text.find("{"), text.rfind("}")
    if 0 <= start < end:
        candidates.append(text[start : end + 1])

    for candidate in candidates:
        try:
            parsed = json.loads(candidate)
        except (ValueError, TypeError):
            continue
        if not isinstance(parsed, dict):
            continue
        code = parsed.get("code")
        if not isinstance(code, str):
            continue
        return (
            code,
            _coerce_explanation(parsed.get("explanation")),
            _coerce_warnings(parsed.get("warnings")),
        )
    return None


def _coerce_explanation(value: object) -> str | None:
    if isinstance(value, str) and value.strip():
        return value.strip()
    return None


def _coerce_warnings(value: object) -> list[str]:
    if isinstance(value, str) and value.strip():
        return [value.strip()]
    if not isinstance(value, list):
        return []
    return [item.strip() for item in value if isinstance(item, str) and item.strip()]
