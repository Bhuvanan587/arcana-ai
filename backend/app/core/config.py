"""Centralized, environment-driven application configuration.

Every value can be overridden through environment variables prefixed with
``ARCANA_`` (or a local ``backend/.env`` file). No secret is declared, read or
logged here: provider credentials are a Day 4+ concern and must never be
committed to the repository.
"""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Any

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

# backend/app/core/config.py -> backend/
BACKEND_ROOT = Path(__file__).resolve().parents[2]

DEFAULT_ALLOWED_ORIGINS: tuple[str, ...] = (
    "http://localhost:5173",
    "http://127.0.0.1:5173",
)


class Settings(BaseSettings):
    """Runtime configuration for the ARCANA API."""

    model_config = SettingsConfigDict(
        env_prefix="ARCANA_",
        env_file=BACKEND_ROOT / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "ARCANA API"
    app_version: str = "0.3.0"
    api_v1_prefix: str = "/api/v1"
    debug: bool = False
    log_level: str = "INFO"

    # Origins allowed to call the API from a browser. Accepts a JSON list or a
    # comma-separated string so `.env` files stay readable.
    allowed_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: list(DEFAULT_ALLOWED_ORIGINS),
        description="Frontend origins permitted by CORS.",
    )

    # Largest accepted source snippet, in characters.
    max_source_code_length: int = Field(default=100_000, ge=1)

    # Coarse protection against hostile payloads, in bytes.
    max_request_body_bytes: int = Field(default=1_048_576, ge=1)

    @field_validator("allowed_origins", mode="before")
    @classmethod
    def _parse_allowed_origins(cls, value: Any) -> Any:
        """Accept ``["a", "b"]``, ``a,b`` or an empty value from the environment."""
        if isinstance(value, str):
            text = value.strip()
            if not text:
                return []
            if text.startswith("["):
                parsed = json.loads(text)
                if not isinstance(parsed, list):
                    raise ValueError("allowed_origins JSON value must be a list of origins.")
                return parsed
            return [origin.strip() for origin in text.split(",") if origin.strip()]
        return value

    @field_validator("allowed_origins")
    @classmethod
    def _require_origin_scheme(cls, value: list[str]) -> list[str]:
        for origin in value:
            if not origin.startswith(("http://", "https://")):
                raise ValueError(
                    f"Origin '{origin}' must start with http:// or https://."
                )
        return value

    @model_validator(mode="after")
    def _body_cap_covers_source_cap(self) -> "Settings":
        if self.max_request_body_bytes < self.max_source_code_length:
            raise ValueError(
                "max_request_body_bytes must be greater than or equal to "
                "max_source_code_length, otherwise valid payloads would be rejected."
            )
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the process-wide settings instance (cached).

    Tests (and future configuration reloads) can call
    ``get_settings.cache_clear()`` to rebuild it from the environment.
    """
    return Settings()
