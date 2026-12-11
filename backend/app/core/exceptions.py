"""Client-safe application exception hierarchy.

Exceptions carry an HTTP status code plus a stable machine-readable ``code``.
The API layer (``app.api.error_handlers``) converts them into the shared error
envelope. Messages are written for API consumers and never contain stack
traces, credentials or user source code.
"""

from __future__ import annotations

from collections.abc import Sequence


class ArcanaError(Exception):
    """Base class for expected, safely reportable application errors."""

    status_code: int = 500
    code: str = "internal_error"
    default_message: str = "An unexpected internal error occurred."

    def __init__(self, message: str | None = None) -> None:
        self.message = message or self.default_message
        super().__init__(self.message)


class OperationNotImplementedError(ArcanaError):
    """Raised while an operation has no AI provider wired to it (HTTP 501)."""

    status_code = 501
    code = "operation_not_implemented"
    default_message = "This operation is not implemented yet."

    def __init__(self, operation_label: str) -> None:
        super().__init__(
            f"{operation_label} is not implemented yet. ARCANA validated the request, "
            "but no AI provider is integrated in this phase, so no code was generated."
        )


class UnsupportedDocumentationStyleError(ArcanaError):
    """The documentation style does not apply to the source language."""

    status_code = 422
    code = "unsupported_documentation_style"

    def __init__(self, *, style: str, language: str, supported: Sequence[str]) -> None:
        super().__init__(
            f"Documentation style '{style}' is not supported for language "
            f"'{language}'. Supported styles: {', '.join(supported)}."
        )


class IncompatibleTestFrameworkError(ArcanaError):
    """The testing framework cannot target the source language."""

    status_code = 422
    code = "incompatible_test_framework"

    def __init__(
        self, *, framework: str, language: str, supported: Sequence[str]
    ) -> None:
        super().__init__(
            f"Testing framework '{framework}' is not supported for language "
            f"'{language}'. Supported frameworks: {', '.join(supported)}."
        )


class IdenticalLanguagesError(ArcanaError):
    """Porting requires a target language different from the source language."""

    status_code = 422
    code = "identical_languages"

    def __init__(self, *, language: str) -> None:
        super().__init__(
            f"Source and target languages must differ; both were '{language}'."
        )
