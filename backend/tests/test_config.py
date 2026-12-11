"""Configuration loading tests (environment-driven, no secrets involved)."""

from __future__ import annotations

import pytest
from pydantic import ValidationError

from app.core.config import DEFAULT_ALLOWED_ORIGINS, Settings


def test_defaults_cover_local_frontend_development() -> None:
    settings = Settings(_env_file=None)

    assert "http://localhost:5173" in settings.allowed_origins
    assert settings.api_v1_prefix == "/api/v1"
    assert settings.app_name
    assert settings.app_version
    assert settings.max_source_code_length > 0
    assert settings.max_request_body_bytes >= settings.max_source_code_length


def test_default_origins_are_the_documented_ones() -> None:
    assert "http://localhost:5173" in DEFAULT_ALLOWED_ORIGINS
    assert "http://127.0.0.1:5173" in DEFAULT_ALLOWED_ORIGINS


def test_allowed_origins_accept_a_comma_separated_value(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv(
        "ARCANA_ALLOWED_ORIGINS",
        "http://localhost:5173, http://localhost:4173",
    )

    settings = Settings(_env_file=None)

    assert settings.allowed_origins == [
        "http://localhost:5173",
        "http://localhost:4173",
    ]


def test_allowed_origins_accept_a_json_list(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(
        "ARCANA_ALLOWED_ORIGINS", '["http://localhost:5173", "https://arcana.test"]'
    )

    settings = Settings(_env_file=None)

    assert settings.allowed_origins == [
        "http://localhost:5173",
        "https://arcana.test",
    ]


def test_origins_require_a_scheme(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ARCANA_ALLOWED_ORIGINS", "localhost:5173")

    with pytest.raises(ValidationError):
        Settings(_env_file=None)


def test_max_source_code_length_must_be_positive() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, max_source_code_length=0)


def test_body_cap_must_cover_the_source_cap() -> None:
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            max_source_code_length=5_000,
            max_request_body_bytes=1_000,
        )


def test_debug_mode_can_be_enabled_via_environment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("ARCANA_DEBUG", "true")

    assert Settings(_env_file=None).debug is True
