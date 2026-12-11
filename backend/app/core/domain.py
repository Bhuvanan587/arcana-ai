"""Centralized ARCANA domain vocabulary and compatibility rules.

This module is the single source of truth for:

* the languages ARCANA accepts,
* the test frameworks available per language,
* the documentation styles available per language,
* the documentation levels and test-coverage preferences.

Schemas, services and route handlers consume these definitions instead of
duplicating them, so a rule can never drift between layers.

Identifiers mirror the frontend (``src/types/index.ts``). Lookups are
case-normalized and separator-normalized, which means both the canonical
backend spelling and the frontend spelling are accepted — for example
``"edge_cases"`` and ``"edge-cases"``, ``"cpp"`` and ``"C++"``,
``"go-test"`` and ``"testing"``.
"""

from __future__ import annotations

from enum import StrEnum
from typing import Mapping


def normalize_token(value: str) -> str:
    """Lowercase a token and collapse ``_``/``-`` separators for alias matching."""
    return " ".join(
        value.strip().lower().replace("_", " ").replace("-", " ").split()
    )


# --------------------------------------------------------------------------- #
# Languages
# --------------------------------------------------------------------------- #


class Language(StrEnum):
    """Languages ARCANA supports in this phase."""

    PYTHON = "python"
    JAVASCRIPT = "javascript"
    TYPESCRIPT = "typescript"
    JAVA = "java"
    CPP = "cpp"
    GO = "go"

    @property
    def label(self) -> str:
        return LANGUAGE_LABELS[self]

    @classmethod
    def _missing_(cls, value: object) -> "Language | None":
        if isinstance(value, str):
            return LANGUAGE_ALIASES.get(normalize_token(value))
        return None


LANGUAGE_LABELS: Mapping[Language, str] = {
    Language.PYTHON: "Python",
    Language.JAVASCRIPT: "JavaScript",
    Language.TYPESCRIPT: "TypeScript",
    Language.JAVA: "Java",
    Language.CPP: "C++",
    Language.GO: "Go",
}

LANGUAGE_ALIASES: dict[str, Language] = {
    normalize_token(language.value): language for language in Language
}
LANGUAGE_ALIASES.update(
    {
        normalize_token("py"): Language.PYTHON,
        normalize_token("js"): Language.JAVASCRIPT,
        normalize_token("ts"): Language.TYPESCRIPT,
        normalize_token("c++"): Language.CPP,
        normalize_token("cplusplus"): Language.CPP,
        normalize_token("golang"): Language.GO,
    }
)


# --------------------------------------------------------------------------- #
# Test frameworks
# --------------------------------------------------------------------------- #


class TestFramework(StrEnum):
    """Test frameworks ARCANA can target."""

    PYTEST = "pytest"
    UNITTEST = "unittest"
    JEST = "jest"
    VITEST = "vitest"
    JUNIT = "junit"
    GOOGLETEST = "googletest"
    CATCH2 = "catch2"
    GO_TEST = "go-test"

    @property
    def label(self) -> str:
        return TEST_FRAMEWORK_LABELS[self]

    @classmethod
    def _missing_(cls, value: object) -> "TestFramework | None":
        if isinstance(value, str):
            return TEST_FRAMEWORK_ALIASES.get(normalize_token(value))
        return None


TEST_FRAMEWORK_LABELS: Mapping[TestFramework, str] = {
    TestFramework.PYTEST: "pytest",
    TestFramework.UNITTEST: "unittest",
    TestFramework.JEST: "Jest",
    TestFramework.VITEST: "Vitest",
    TestFramework.JUNIT: "JUnit",
    TestFramework.GOOGLETEST: "GoogleTest",
    TestFramework.CATCH2: "Catch2",
    TestFramework.GO_TEST: "Go testing package",
}

TEST_FRAMEWORK_ALIASES: dict[str, TestFramework] = {
    normalize_token(framework.value): framework for framework in TestFramework
}
TEST_FRAMEWORK_ALIASES.update(
    {
        normalize_token("testing"): TestFramework.GO_TEST,
        normalize_token("go testing"): TestFramework.GO_TEST,
        normalize_token("google test"): TestFramework.GOOGLETEST,
        normalize_token("gtest"): TestFramework.GOOGLETEST,
        normalize_token("catch 2"): TestFramework.CATCH2,
        normalize_token("junit 5"): TestFramework.JUNIT,
    }
)

# Order matters: the first entry is the language's default framework and
# mirrors `defaultTestFramework` in the frontend language configuration.
TEST_FRAMEWORKS_BY_LANGUAGE: Mapping[Language, tuple[TestFramework, ...]] = {
    Language.PYTHON: (TestFramework.PYTEST, TestFramework.UNITTEST),
    Language.JAVASCRIPT: (TestFramework.JEST, TestFramework.VITEST),
    Language.TYPESCRIPT: (TestFramework.VITEST, TestFramework.JEST),
    Language.JAVA: (TestFramework.JUNIT,),
    Language.CPP: (TestFramework.GOOGLETEST, TestFramework.CATCH2),
    Language.GO: (TestFramework.GO_TEST,),
}


# --------------------------------------------------------------------------- #
# Documentation styles and levels
# --------------------------------------------------------------------------- #


class DocumentationStyle(StrEnum):
    """Documentation conventions offered by Illuminate."""

    STANDARD = "standard"
    GOOGLE = "google"
    NUMPY = "numpy"
    JSDOC = "jsdoc"

    @property
    def label(self) -> str:
        return DOCUMENTATION_STYLE_LABELS[self]

    @classmethod
    def _missing_(cls, value: object) -> "DocumentationStyle | None":
        if isinstance(value, str):
            return DOCUMENTATION_STYLE_ALIASES.get(normalize_token(value))
        return None


DOCUMENTATION_STYLE_LABELS: Mapping[DocumentationStyle, str] = {
    DocumentationStyle.STANDARD: "Standard",
    DocumentationStyle.GOOGLE: "Google style",
    DocumentationStyle.NUMPY: "NumPy style",
    DocumentationStyle.JSDOC: "JSDoc",
}

DOCUMENTATION_STYLE_ALIASES: dict[str, DocumentationStyle] = {
    normalize_token(style.value): style for style in DocumentationStyle
}
DOCUMENTATION_STYLE_ALIASES.update(
    {
        normalize_token("google style"): DocumentationStyle.GOOGLE,
        normalize_token("google docstring"): DocumentationStyle.GOOGLE,
        normalize_token("numpy style"): DocumentationStyle.NUMPY,
        normalize_token("numpy docstring"): DocumentationStyle.NUMPY,
        normalize_token("js doc"): DocumentationStyle.JSDOC,
        normalize_token("jsdoc style"): DocumentationStyle.JSDOC,
    }
)

# `standard` applies everywhere; formal conventions are language-specific.
DOCUMENTATION_STYLES_BY_LANGUAGE: Mapping[
    Language, tuple[DocumentationStyle, ...]
] = {
    Language.PYTHON: (
        DocumentationStyle.STANDARD,
        DocumentationStyle.GOOGLE,
        DocumentationStyle.NUMPY,
    ),
    Language.JAVASCRIPT: (DocumentationStyle.STANDARD, DocumentationStyle.JSDOC),
    Language.TYPESCRIPT: (DocumentationStyle.STANDARD, DocumentationStyle.JSDOC),
    Language.JAVA: (DocumentationStyle.STANDARD,),
    Language.CPP: (DocumentationStyle.STANDARD,),
    Language.GO: (DocumentationStyle.STANDARD,),
}


class DocumentationLevel(StrEnum):
    """Depth of the generated documentation."""

    MINIMAL = "minimal"
    DETAILED = "detailed"

    @property
    def label(self) -> str:
        return DOCUMENTATION_LEVEL_LABELS[self]


DOCUMENTATION_LEVEL_LABELS: Mapping[DocumentationLevel, str] = {
    DocumentationLevel.MINIMAL: "Minimal",
    DocumentationLevel.DETAILED: "Detailed",
}


# --------------------------------------------------------------------------- #
# Test-coverage preferences
# --------------------------------------------------------------------------- #


class TestPreference(StrEnum):
    """Coverage preferences offered by Prove."""

    BASIC = "basic"
    EDGE_CASES = "edge_cases"
    BOUNDARY_CONDITIONS = "boundary_conditions"
    INVALID_INPUTS = "invalid_inputs"

    @property
    def label(self) -> str:
        return TEST_PREFERENCE_LABELS[self]

    @classmethod
    def _missing_(cls, value: object) -> "TestPreference | None":
        if isinstance(value, str):
            return TEST_PREFERENCE_ALIASES.get(normalize_token(value))
        return None


TEST_PREFERENCE_LABELS: Mapping[TestPreference, str] = {
    TestPreference.BASIC: "Basic tests",
    TestPreference.EDGE_CASES: "Edge cases",
    TestPreference.BOUNDARY_CONDITIONS: "Boundary conditions",
    TestPreference.INVALID_INPUTS: "Invalid input",
}

TEST_PREFERENCE_ALIASES: dict[str, TestPreference] = {
    normalize_token(preference.value): preference for preference in TestPreference
}
TEST_PREFERENCE_ALIASES.update(
    {
        normalize_token("edge case"): TestPreference.EDGE_CASES,
        normalize_token("boundary"): TestPreference.BOUNDARY_CONDITIONS,
        normalize_token("boundary cases"): TestPreference.BOUNDARY_CONDITIONS,
        normalize_token("invalid input"): TestPreference.INVALID_INPUTS,
    }
)


# --------------------------------------------------------------------------- #
# Public helpers (used by schemas, services and the health endpoint)
# --------------------------------------------------------------------------- #

SUPPORTED_LANGUAGES: tuple[Language, ...] = tuple(Language)


def supported_language_values() -> list[str]:
    """Canonical language identifiers, in display order."""
    return [language.value for language in SUPPORTED_LANGUAGES]


def test_frameworks_for(language: Language) -> tuple[TestFramework, ...]:
    return TEST_FRAMEWORKS_BY_LANGUAGE[language]


def is_test_framework_supported(
    language: Language, framework: TestFramework
) -> bool:
    return framework in TEST_FRAMEWORKS_BY_LANGUAGE[language]


def default_test_framework(language: Language) -> TestFramework:
    return TEST_FRAMEWORKS_BY_LANGUAGE[language][0]


def documentation_styles_for(language: Language) -> tuple[DocumentationStyle, ...]:
    return DOCUMENTATION_STYLES_BY_LANGUAGE[language]


def is_documentation_style_supported(
    language: Language, style: DocumentationStyle
) -> bool:
    return style in DOCUMENTATION_STYLES_BY_LANGUAGE[language]
