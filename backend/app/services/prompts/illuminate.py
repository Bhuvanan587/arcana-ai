"""Illuminate prompt builder — add meaningful comments and docstrings."""

from __future__ import annotations

from typing import Mapping

from app.core.domain import DocumentationLevel, DocumentationStyle
from app.schemas.documentation import DocumentationRequest
from app.services.prompts.shared import (
    OUTPUT_CONTRACT,
    SYSTEM_PROMPT,
    wrap_source_code,
)

_STYLE_GUIDANCE: Mapping[DocumentationStyle, str] = {
    DocumentationStyle.STANDARD: (
        "language-native comments and docstrings with no formal convention"
    ),
    DocumentationStyle.GOOGLE: (
        "Python docstrings with Args, Returns and Raises sections"
    ),
    DocumentationStyle.NUMPY: (
        "NumPy docstrings with underlined Parameters and Returns sections"
    ),
    DocumentationStyle.JSDOC: "JSDoc blocks with @param, @returns and @throws tags",
}

_LEVEL_GUIDANCE: Mapping[DocumentationLevel, str] = {
    DocumentationLevel.MINIMAL: (
        "one-line summaries and short inline notes only"
    ),
    DocumentationLevel.DETAILED: (
        "every public function, method and class gets a full docstring covering "
        "parameters, return values and raised errors, plus clarifying inline "
        "comments"
    ),
}


def build_illuminate_prompt(request: DocumentationRequest) -> tuple[str, str]:
    """Return ``(system, user)`` prompts for a documentation request."""
    style = request.documentation_style
    level = request.documentation_level

    lines = [
        "Operation: Illuminate — document the supplied source code.",
        f"Source language: {request.source_language.label}",
        f"Documentation style: {style.label} — {_STYLE_GUIDANCE[style]}",
        f"Documentation depth: {level.label} — {_LEVEL_GUIDANCE[level]}",
        "",
        "Requirements:",
        "- Preserve the original code's behaviour exactly; do not refactor, rename or reorder logic.",
        "- Add meaningful comments and docstrings that explain intent, not obvious syntax.",
        f"- Follow the {style.label} convention described above.",
        "- Avoid unnecessary or redundant comments.",
        "- Preserve the original formatting, indentation and structure where possible.",
        "- Return the complete documented source file.",
        "",
        wrap_source_code(request.source_code),
        "",
        OUTPUT_CONTRACT,
    ]
    return SYSTEM_PROMPT, "\n".join(lines)
