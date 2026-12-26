"""Provider configuration and factory tests (no network, no real keys)."""

from __future__ import annotations

import pytest

from app.core.config import Settings
from app.services.providers import create_provider
from app.services.providers.deeprelay import (
    DEEPRELAY_BASE_URL,
    DEEPRELAY_DEFAULT_MODEL,
)
from app.services.providers.errors import ProviderConfigurationError

CANARY_KEY = "sk-canary-never-logged"


def _settings(**overrides: object) -> Settings:
    return Settings(_env_file=None, **overrides)  # type: ignore[arg-type]


def test_provider_is_disabled_by_default() -> None:
    settings = _settings()

    assert settings.ai_provider == "none"
    assert settings.ai_enabled is False
    assert create_provider(settings) is None


def test_disabled_names_all_resolve_to_no_provider() -> None:
    for name in ("none", "disabled", "off", ""):
        settings = _settings(ai_provider=name, ai_api_key=CANARY_KEY)
        assert create_provider(settings) is None


def test_deeprelay_provider_uses_verified_defaults() -> None:
    settings = _settings(ai_provider="deeprelay", ai_api_key=CANARY_KEY)

    provider = create_provider(settings)

    assert provider is not None
    assert provider.config.base_url == DEEPRELAY_BASE_URL
    assert provider.config.model == DEEPRELAY_DEFAULT_MODEL
    assert provider.config.api_key == CANARY_KEY
    assert provider.config.chat_completions_url.endswith("/chat/completions")


def test_deeprelay_defaults_can_be_overridden() -> None:
    settings = _settings(
        ai_provider="deeprelay",
        ai_api_key=CANARY_KEY,
        ai_base_url="https://custom.test/v1",
        ai_model="custom/model",
        ai_timeout=15.0,
    )

    provider = create_provider(settings)

    assert provider is not None
    assert provider.config.base_url == "https://custom.test/v1"
    assert provider.config.model == "custom/model"
    assert provider.config.timeout == 15.0


def test_enabled_provider_requires_an_api_key() -> None:
    settings = _settings(ai_provider="deeprelay", ai_api_key="")

    with pytest.raises(ProviderConfigurationError):
        create_provider(settings)


def test_openai_compatible_provider_requires_url_and_model() -> None:
    settings = _settings(
        ai_provider="openai-compatible", ai_api_key=CANARY_KEY
    )

    with pytest.raises(ProviderConfigurationError):
        create_provider(settings)


def test_unknown_provider_name_is_rejected() -> None:
    settings = _settings(ai_provider="mystery", ai_api_key=CANARY_KEY)

    with pytest.raises(ProviderConfigurationError):
        create_provider(settings)


def test_secret_is_not_exposed_in_settings_repr() -> None:
    settings = _settings(ai_provider="deeprelay", ai_api_key=CANARY_KEY)

    assert CANARY_KEY not in repr(settings)
    assert CANARY_KEY not in str(settings)


def test_ai_enabled_reflects_provider_and_key() -> None:
    assert _settings(ai_provider="deeprelay", ai_api_key=CANARY_KEY).ai_enabled
    assert not _settings(ai_provider="deeprelay", ai_api_key="").ai_enabled
    assert not _settings(ai_provider="none", ai_api_key=CANARY_KEY).ai_enabled
