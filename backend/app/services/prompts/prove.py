"""Prove prompt builder — generate a unit test suite."""

from __future__ import annotations

from typing import Mapping

from app.core.domain import TestPreference
from app.schemas.testing import TestGenerationRequest
from app.services.prompts.shared import (
    OUTPUT_CONTRACT,
    SYSTEM_PROMPT,
    wrap_source_code,
)

_PREFERENCE_GUIDANCE: Mapping[TestPreference, str] = {
    TestPreference.BASIC: "normal behaviour of every public function or method",
    TestPreference.EDGE_CASES: (
        "edge cases such as empty inputs, single values, duplicates and "
        "unusual shapes"
    ),
    TestPreference.BOUNDARY_CONDITIONS: (
        "boundary conditions such as zero, limits and maximum values"
    ),
    TestPreference.INVALID_INPUTS: (
        "invalid inputs and the expected failures or exceptions"
    ),
}


def build_prove_prompt(request: TestGenerationRequest) -> tuple[str, str]:
    """Return ``(system, user)`` prompts for a test-generation request."""
    coverage = "; ".join(
        f"{preference.label} — {_PREFERENCE_GUIDANCE[preference]}"
        for preference in request.test_preferences
    )

    lines = [
        "Operation: Prove — generate a unit test suite for the supplied source code.",
        f"Source language: {request.source_language.label}",
        f"Testing framework: {request.testing_framework.label}",
        f"Requested coverage: {coverage}",
        "",
        "Requirements:",
        f"- Use the {request.testing_framework.label} framework and its idiomatic structure, imports and assertions.",
        "- Cover the requested coverage: " + coverage + ".",
        "- Cover normal behaviour, edge cases, boundary conditions and invalid inputs when requested.",
        "- Test only the functions, classes and APIs that exist in the supplied source; never invent undocumented APIs.",
        '- When the source code is ambiguous, record your assumption in "warnings" instead of guessing silently.',
        "- Return the complete test file, including imports, ready to run.",
        "",
        wrap_source_code(request.source_code),
        "",
        OUTPUT_CONTRACT,
    ]
    return SYSTEM_PROMPT, "\n".join(lines)
