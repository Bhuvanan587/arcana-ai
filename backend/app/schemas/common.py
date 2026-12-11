"""Shared request and response building blocks.

Requests accept both the canonical snake_case field names and the camelCase
names the React frontend already produces, so Day 4 can wire the UI without
reshaping its payloads. Responses always use the canonical snake_case contract.
"""

from __future__ import annotations

from collections.abc import Mapping
from enum import StrEnum
from typing import Annotated, Any, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, model_validator
from pydantic_core import PydanticCustomError

from app.core.config import get_settings

EMPTY_SOURCE_CODE_MESSAGE = "Source code must not be empty."
SOURCE_CODE_TOO_LARGE_MESSAGE = (
    "Source code exceeds the maximum length of {limit} characters."
)


def validate_source_code(value: Any) -> str:
    """Reject empty or oversized source code without altering the code itself."""
    if not isinstance(value, str):
        raise PydanticCustomError(
            "source_code_type", "Source code must be a string."
        )
    if not value.strip():
        raise PydanticCustomError("source_code_empty", EMPTY_SOURCE_CODE_MESSAGE)
    limit = get_settings().max_source_code_length
    if len(value) > limit:
        raise PydanticCustomError(
            "source_code_too_large",
            SOURCE_CODE_TOO_LARGE_MESSAGE,
            {"limit": limit},
        )
    return value


#: Shared, centrally validated source-code field type.
SourceCode = Annotated[str, BeforeValidator(validate_source_code)]

#: Frontend payload keys mapped onto the canonical backend field names.
#: The React app already emits camelCase (``sourceCode``, ``testFramework``, ...);
#: normalising here keeps one documented snake_case contract on the server.
FRONTEND_FIELD_ALIASES: Mapping[str, str] = {
    "sourceCode": "source_code",
    "sourceLanguage": "source_language",
    "sourceLanguageId": "source_language",
    "source_language_id": "source_language",
    "documentationStyle": "documentation_style",
    "documentationLevel": "documentation_level",
    "testFramework": "testing_framework",
    "testingFramework": "testing_framework",
    "test_framework": "testing_framework",
    "framework": "testing_framework",
    "testPreferences": "test_preferences",
    "targetLanguage": "target_language",
    "targetLanguageId": "target_language",
    "target_language_id": "target_language",
}


class RequestModel(BaseModel):
    """Base class for inbound payloads.

    Accepts both the canonical snake_case contract and the frontend camelCase
    keys, while rejecting unknown fields so typos surface as HTTP 422 instead of
    being silently ignored.
    """

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=False,
    )

    @model_validator(mode="before")
    @classmethod
    def _normalise_frontend_keys(cls, data: Any) -> Any:
        if not isinstance(data, Mapping):
            return data
        canonical: dict[Any, Any] = {}
        for key, value in data.items():
            target = (
                FRONTEND_FIELD_ALIASES.get(key, key)
                if isinstance(key, str)
                else key
            )
            if target in canonical:
                raise ValueError(f"Duplicate value supplied for '{target}'.")
            canonical[target] = value
        return canonical


# --------------------------------------------------------------------------- #
# Operation vocabulary
# --------------------------------------------------------------------------- #


class OperationId(StrEnum):
    """Stable identifiers for the operations ARCANA exposes."""

    DOCUMENTATION = "documentation"
    TESTS = "tests"
    PORTING = "porting"


class OperationStatus(StrEnum):
    """Lifecycle state of an operation response."""

    COMPLETED = "completed"
    NOT_IMPLEMENTED = "not_implemented"


class OperationResponse(BaseModel):
    """Consistent response body for every operation endpoint."""

    model_config = ConfigDict(extra="forbid")

    status: OperationStatus = Field(
        description="Outcome of the operation.",
    )
    operation: OperationId = Field(
        description="Operation that produced this response.",
    )
    generated_code: str | None = Field(
        default=None,
        description=(
            "Generated code. Absent until an AI provider is integrated, so a "
            "successful response never contains invented output."
        ),
    )
    explanation: str | None = Field(
        default=None,
        description="Human-readable summary of what was generated.",
    )
    warnings: list[str] = Field(
        default_factory=list,
        description="Non-fatal advisories produced while generating.",
    )


# --------------------------------------------------------------------------- #
# Error vocabulary
# --------------------------------------------------------------------------- #


class ErrorDetail(BaseModel):
    """A single, client-safe field-level error."""

    model_config = ConfigDict(extra="forbid")

    field: str | None = Field(
        default=None,
        description="Payload location, e.g. 'source_code' or 'request'.",
    )
    message: str = Field(description="Human-readable explanation.")
    type: str | None = Field(
        default=None,
        description="Machine-readable validation error type.",
    )


class ErrorBody(BaseModel):
    """The error payload shared by every failed request."""

    model_config = ConfigDict(extra="forbid")

    code: str = Field(description="Stable, machine-readable error code.")
    message: str = Field(description="Human-readable explanation.")
    request_id: str | None = Field(
        default=None,
        description="Correlation id, also returned as the X-Request-ID header.",
    )
    details: list[ErrorDetail] = Field(
        default_factory=list,
        description="Field-level validation details, when applicable.",
    )


class ErrorResponse(BaseModel):
    """Envelope returned for every non-2xx response."""

    model_config = ConfigDict(extra="forbid")

    error: ErrorBody


# --------------------------------------------------------------------------- #
# Health
# --------------------------------------------------------------------------- #


class HealthResponse(BaseModel):
    """Liveness plus the capabilities of this build."""

    model_config = ConfigDict(extra="forbid")

    status: Literal["ok"] = Field(default="ok", description="Service liveness.")
    service: str = Field(description="Application name.")
    version: str = Field(description="Application version.")
    api_version: str = Field(description="API version segment.")
    debug: bool = Field(description="Whether debug mode is enabled.")
    supported_languages: list[str] = Field(
        description="Canonical language identifiers accepted by the API."
    )
    operations: dict[str, OperationStatus] = Field(
        description="Implemented status of each operation endpoint."
    )
    max_source_code_length: int = Field(
        description="Maximum accepted source-code length in characters."
    )
