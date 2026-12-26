"""Provider-layer error hierarchy (Day 4).

Every provider failure maps onto the existing ``ArcanaError`` envelope so the
API layer keeps returning one consistent error shape. Messages are written for
API consumers: they never contain API keys, authorization headers, upstream
response bodies or user source code.
"""

from __future__ import annotations

from app.core.exceptions import ArcanaError


class ProviderError(ArcanaError):
    """Base class for failures originating from the AI provider."""

    status_code = 502
    code = "provider_error"
    default_message = "The AI provider request failed."


class ProviderConfigurationError(ProviderError):
    """The provider was enabled but its configuration is incomplete or invalid."""

    status_code = 500
    code = "provider_configuration_error"
    default_message = "The AI provider is misconfigured."


class ProviderAuthenticationError(ProviderError):
    """The provider rejected the configured credentials (HTTP 401/403)."""

    status_code = 502
    code = "provider_authentication_failed"
    default_message = (
        "The AI provider rejected the server's credentials. "
        "Check the provider configuration."
    )


class ProviderRateLimitError(ProviderError):
    """The provider refused the request because a rate limit was reached."""

    status_code = 429
    code = "provider_rate_limited"
    default_message = (
        "The AI provider rate limit was reached. Retry the request shortly."
    )


class ProviderTimeoutError(ProviderError):
    """The provider did not answer within the configured timeout."""

    status_code = 504
    code = "provider_timeout"
    default_message = "The AI provider did not respond in time."


class ProviderUpstreamError(ProviderError):
    """The provider returned an error status or was unreachable."""

    status_code = 502
    code = "provider_upstream_error"
    default_message = "The AI provider returned an error."


class ProviderResponseError(ProviderError):
    """The provider answered, but the payload could not be used."""

    status_code = 502
    code = "provider_invalid_response"
    default_message = "The AI provider returned an unusable response."


class ProviderEmptyResponseError(ProviderResponseError):
    """The provider returned no usable content."""

    code = "provider_empty_response"
    default_message = "The AI provider returned an empty response."


class ProviderContentFilteredError(ProviderResponseError):
    """The provider refused to answer because of a content policy."""

    code = "provider_content_filtered"
    default_message = "The AI provider declined to produce a response."
