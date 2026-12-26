"""Transmute prompt builder — port code between supported languages."""

from __future__ import annotations

from app.schemas.porting import CodePortingRequest
from app.services.prompts.shared import (
    OUTPUT_CONTRACT,
    SYSTEM_PROMPT,
    wrap_source_code,
)


def build_transmute_prompt(request: CodePortingRequest) -> tuple[str, str]:
    """Return ``(system, user)`` prompts for a code-porting request."""
    source = request.source_language.label
    target = request.target_language.label

    lines = [
        f"Operation: Transmute — port the supplied {source} code to {target}.",
        f"Source language: {source}",
        f"Target language: {target}",
        "",
        "Requirements:",
        f"- Convert the code into idiomatic {target}.",
        "- Preserve the original behaviour and intent exactly.",
        f"- Use {target}'s standard library, types and data structures, and handle differences from {source} explicitly.",
        "- Do not silently omit functionality, error handling or edge cases.",
        '- Record any unavoidable assumption or limitation in "warnings".',
        f"- Return the complete {target} source file, including imports, ready to compile or run.",
        "",
        wrap_source_code(request.source_code),
        "",
        OUTPUT_CONTRACT,
    ]
    return SYSTEM_PROMPT, "\n".join(lines)
