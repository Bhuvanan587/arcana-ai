"""Provider factory — turns settings into a shared ``AIProvider`` instance.

The factory is the single place that resolves ``ARCANA_AI_PROVIDER``. An
unconfigured deployment resolves to ``None``, which keeps the Day 3 behaviour:
operations answer HTTP 501 and ARCANA never fabricates output.

Adding another OpenAI-compatible service only means adding a branch here plus
its verified defaults — no route or operation service changes.
"""

from __future__ import annotations

import httpx

from app.core.config import Settings
from app.services.providers.deeprelay import (
    DEEPRELAY_BASE_URL,
    DEEPRELAY_DEFAULT_MODEL,
    DEEPRELAY_PROVIDER_NAME,
)
from app.services.providers.errors import ProviderConfigurationError
from app.services.providers.openai_compatible import (
    OpenAICompatibleProvider,
    ProviderConfig,
)

#: Provider names that explicitly disable AI generation.
DISABLED_PROVIDER_NAMES = frozenset({"", "none", "disabled", "off"})

#: Names accepted for the DeepRelay/DeepSeek OpenAI-compatible service.
DEEPRELAY_PROVIDER_NAMES = frozenset(
    {DEEPRELAY_PROVIDER_NAME, "deepseek", "deeprelay-deepseek"}
)

#: Name for a generic OpenAI-compatible endpoint (requires explicit URL/model).
GENERIC_PROVIDER_NAME = "openai-compatible"


def create_provider(
    settings: Settings,
    *,
    transport: httpx.AsyncBaseTransport | None = None,
) -> OpenAICompatibleProvider | None:
    """Build the configured provider, or ``None`` when AI is disabled."""
    name = (settings.ai_provider or "").strip().lower()

    if name in DISABLED_PROVIDER_NAMES:
        return None

    if name in DEEPRELAY_PROVIDER_NAMES:
        base_url = settings.ai_base_url or DEEPRELAY_BASE_URL
        model = settings.ai_model or DEEPRELAY_DEFAULT_MODEL
    elif name == GENERIC_PROVIDER_NAME:
        base_url = settings.ai_base_url or ""
        model = settings.ai_model or ""
        if not base_url or not model:
            raise ProviderConfigurationError(
                "The 'openai-compatible' provider requires ARCANA_AI_BASE_URL "
                "and ARCANA_AI_MODEL to be set."
            )
    else:
        raise ProviderConfigurationError(
            f"Unknown ARCANA_AI_PROVIDER '{name}'. Supported values: none, "
            f"{DEEPRELAY_PROVIDER_NAME}, {GENERIC_PROVIDER_NAME}."
        )

    api_key = (settings.ai_api_key or "").strip()
    if not api_key:
        raise ProviderConfigurationError(
            "ARCANA_AI_API_KEY is required when an AI provider is enabled."
        )

    if not base_url:
        raise ProviderConfigurationError(
            "ARCANA_AI_BASE_URL is required when an AI provider is enabled."
        )
    if not model:
        raise ProviderConfigurationError(
            "ARCANA_AI_MODEL is required when an AI provider is enabled."
        )

    config = ProviderConfig(
        name=name,
        base_url=base_url,
        model=model,
        api_key=api_key,
        timeout=settings.ai_timeout,
        max_output_tokens=settings.ai_max_output_tokens,
        temperature=settings.ai_temperature,
        top_p=settings.ai_top_p,
        reasoning_effort=(settings.ai_reasoning_effort or "").strip() or None,
    )
    return OpenAICompatibleProvider(config, transport=transport)
