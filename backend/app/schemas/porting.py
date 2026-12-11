"""Request model for Transmute — ``POST /api/v1/port``."""

from __future__ import annotations

from pydantic import ConfigDict, Field, model_validator

from app.core.domain import Language
from app.schemas.common import RequestModel, SourceCode


class CodePortingRequest(RequestModel):
    """Validated configuration for code porting.

    Both languages must be supported by ARCANA and they must differ: porting a
    language to itself is meaningless and rejected with HTTP 422.
    """

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "source_code": "def add(a: int, b: int) -> int:\n    return a + b\n",
                "source_language": "python",
                "target_language": "go",
            }
        }
    )

    source_code: SourceCode = Field(
        ...,
        description="Source code to port.",
    )
    source_language: Language = Field(
        ...,
        description="Language of the source code.",
    )
    target_language: Language = Field(
        ...,
        description="Language to port the code into.",
    )

    @model_validator(mode="after")
    def _check_distinct_languages(self) -> "CodePortingRequest":
        if self.source_language is self.target_language:
            raise ValueError(
                "Source and target languages must differ; both were "
                f"'{self.source_language.value}'."
            )
        return self
