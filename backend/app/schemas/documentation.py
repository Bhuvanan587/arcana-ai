"""Request model for Illuminate — ``POST /api/v1/document``."""

from __future__ import annotations

from pydantic import ConfigDict, Field, model_validator

from app.core.domain import (
    DocumentationLevel,
    DocumentationStyle,
    Language,
    documentation_styles_for,
    is_documentation_style_supported,
)
from app.schemas.common import RequestModel, SourceCode


class DocumentationRequest(RequestModel):
    """Validated configuration for documentation generation.

    Beyond field validation, the documentation style must be idiomatic for the
    selected language (for example JSDoc only applies to JavaScript and
    TypeScript, Google/NumPy styles only apply to Python).
    """

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "source_code": "def add(a: int, b: int) -> int:\n    return a + b\n",
                "source_language": "python",
                "documentation_style": "google",
                "documentation_level": "detailed",
            }
        }
    )

    source_code: SourceCode = Field(
        ...,
        description="Source code to document.",
    )
    source_language: Language = Field(
        ...,
        description="Language of the source code.",
    )
    documentation_style: DocumentationStyle = Field(
        ...,
        description="Documentation convention to apply.",
    )
    documentation_level: DocumentationLevel = Field(
        ...,
        description="Depth of the generated documentation.",
    )

    @model_validator(mode="after")
    def _check_style_compatibility(self) -> "DocumentationRequest":
        if not is_documentation_style_supported(
            self.source_language, self.documentation_style
        ):
            supported = ", ".join(
                style.value for style in documentation_styles_for(self.source_language)
            )
            raise ValueError(
                f"Documentation style '{self.documentation_style.value}' is not "
                f"supported for language '{self.source_language.value}'. "
                f"Supported styles: {supported}."
            )
        return self
