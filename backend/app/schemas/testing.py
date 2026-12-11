"""Request model for Prove — ``POST /api/v1/tests``."""

from __future__ import annotations

from pydantic import ConfigDict, Field, model_validator

from app.core.domain import (
    Language,
    TestFramework,
    TestPreference,
    is_test_framework_supported,
    test_frameworks_for,
)
from app.schemas.common import RequestModel, SourceCode


class TestGenerationRequest(RequestModel):
    """Validated configuration for test generation.

    The framework must be compatible with the selected language and at least one
    coverage preference must be requested (the frontend enforces the same rule).
    """

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "source_code": "def add(a: int, b: int) -> int:\n    return a + b\n",
                "source_language": "python",
                "testing_framework": "pytest",
                "test_preferences": ["basic", "edge_cases"],
            }
        }
    )

    source_code: SourceCode = Field(
        ...,
        description="Source code to test.",
    )
    source_language: Language = Field(
        ...,
        description="Language of the source code.",
    )
    testing_framework: TestFramework = Field(
        ...,
        description="Testing framework to generate tests for.",
    )
    test_preferences: list[TestPreference] = Field(
        ...,
        min_length=1,
        description="Coverage preferences the generated tests must address.",
    )

    @model_validator(mode="after")
    def _check_framework_compatibility(self) -> "TestGenerationRequest":
        if not is_test_framework_supported(
            self.source_language, self.testing_framework
        ):
            supported = ", ".join(
                framework.value
                for framework in test_frameworks_for(self.source_language)
            )
            raise ValueError(
                f"Testing framework '{self.testing_framework.value}' is not "
                f"supported for language '{self.source_language.value}'. "
                f"Supported frameworks: {supported}."
            )
        return self
