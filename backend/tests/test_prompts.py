"""Prompt builder tests — provider-neutral, deterministic, no network."""

from __future__ import annotations

from app.core.domain import (
    DocumentationLevel,
    DocumentationStyle,
    Language,
    TestFramework as Framework,
    TestPreference as CoveragePreference,
)
from app.schemas.documentation import DocumentationRequest
from app.schemas.porting import CodePortingRequest
from app.schemas.testing import TestGenerationRequest as ProveRequest
from app.services.prompts import (
    build_illuminate_prompt,
    build_prove_prompt,
    build_transmute_prompt,
)

SOURCE = "def add(a: int, b: int) -> int:\n    return a + b\n"


def test_illuminate_prompt_carries_style_depth_and_source() -> None:
    request = DocumentationRequest(
        source_code=SOURCE,
        source_language=Language.PYTHON,
        documentation_style=DocumentationStyle.GOOGLE,
        documentation_level=DocumentationLevel.DETAILED,
    )

    system, user = build_illuminate_prompt(request)

    assert "ARCANA" in system
    assert "Google style" in user
    assert "Detailed" in user
    assert SOURCE in user
    assert "Preserve the original code's behaviour" in user
    assert '"code"' in user  # the structured output contract is present


def test_prove_prompt_carries_framework_and_coverage() -> None:
    request = ProveRequest(
        source_code=SOURCE,
        source_language=Language.PYTHON,
        testing_framework=Framework.PYTEST,
        test_preferences=[
            CoveragePreference.BASIC,
            CoveragePreference.INVALID_INPUTS,
        ],
    )

    _, user = build_prove_prompt(request)

    assert "pytest" in user
    assert "Basic tests" in user
    assert "Invalid input" in user
    assert "never invent undocumented APIs" in user
    assert SOURCE in user


def test_transmute_prompt_names_both_languages() -> None:
    request = CodePortingRequest(
        source_code=SOURCE,
        source_language=Language.PYTHON,
        target_language=Language.GO,
    )

    _, user = build_transmute_prompt(request)

    assert "Python" in user
    assert "Go" in user
    assert "Preserve the original behaviour" in user
    assert "Do not silently omit functionality" in user
    assert SOURCE in user
