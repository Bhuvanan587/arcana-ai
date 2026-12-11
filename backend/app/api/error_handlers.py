"""Consistent JSON error envelopes for every failure mode.

Every non-2xx response — validation failures, unknown routes, unsupported
methods, oversized payloads, unimplemented operations and unexpected
exceptions — shares the same shape::

    {"error": {"code": ..., "message": ..., "request_id": ..., "details": [...]}}

Stack traces and user source code never reach the client.
"""

from __future__ import annotations

import logging
from collections.abc import Sequence
from typing import Any, Mapping

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.exceptions import ArcanaError
from app.schemas.common import ErrorDetail

logger = logging.getLogger(__name__)

_LOCATION_PREFIXES = frozenset({"body", "path", "query", "header", "cookie"})

_STATUS_CODE_NAMES: Mapping[int, str] = {
    400: "bad_request",
    401: "unauthorized",
    403: "forbidden",
    404: "not_found",
    405: "method_not_allowed",
    409: "conflict",
    413: "payload_too_large",
    415: "unsupported_media_type",
    422: "validation_error",
    429: "too_many_requests",
    500: "internal_error",
    501: "operation_not_implemented",
    503: "service_unavailable",
}

_UNEXPECTED_ERROR_MESSAGE = (
    "An unexpected internal error occurred. Retry the request; if it persists, "
    "contact the operators with the request id."
)

_VALUE_ERROR_PREFIX = "Value error, "


def build_error_payload(
    *,
    code: str,
    message: str,
    request_id: str | None = None,
    details: Sequence[ErrorDetail] = (),
) -> dict[str, Any]:
    """Build the shared error envelope as a JSON-serialisable dict."""
    return {
        "error": {
            "code": code,
            "message": message,
            "request_id": request_id,
            "details": [detail.model_dump(mode="json") for detail in details],
        }
    }


def _request_id(request: Request) -> str | None:
    return getattr(request.state, "request_id", None)


def _field_path(location: Sequence[Any]) -> str:
    """Convert a Pydantic error location into a compact field path."""
    parts = [str(part) for part in location if part not in _LOCATION_PREFIXES]
    path = ".".join(parts)
    if not path or path.isdigit():
        # Whole-body problems (JSON decoding, model-level validators).
        return "request"
    return path


def _validation_details(exc: RequestValidationError) -> list[ErrorDetail]:
    return [
        ErrorDetail(
            field=_field_path(error.get("loc", ())),
            message=_clean_message(error.get("msg", "Invalid value.")),
            type=error.get("type"),
        )
        for error in exc.errors()
    ]


def _clean_message(message: str) -> str:
    """Drop Pydantic's ``Value error, `` prefix from validator messages."""
    if message.startswith(_VALUE_ERROR_PREFIX):
        return message[len(_VALUE_ERROR_PREFIX) :]
    return message


async def _handle_arcana_error(request: Request, exc: Exception) -> JSONResponse:
    if not isinstance(exc, ArcanaError):  # pragma: no cover - defensive
        return await _handle_unexpected_error(request, exc)

    logger.warning(
        "Handled application error %s on %s %s (request_id=%s)",
        exc.code,
        request.method,
        request.url.path,
        _request_id(request),
    )
    return JSONResponse(
        status_code=exc.status_code,
        content=build_error_payload(
            code=exc.code,
            message=exc.message,
            request_id=_request_id(request),
        ),
    )


async def _handle_validation_error(request: Request, exc: Exception) -> JSONResponse:
    details = (
        _validation_details(exc) if isinstance(exc, RequestValidationError) else []
    )
    logger.info(
        "Request validation failed on %s %s for fields %s (request_id=%s)",
        request.method,
        request.url.path,
        [detail.field for detail in details],
        _request_id(request),
    )
    return JSONResponse(
        status_code=422,
        content=build_error_payload(
            code="validation_error",
            message="Request validation failed.",
            request_id=_request_id(request),
            details=details,
        ),
    )


async def _handle_http_exception(request: Request, exc: Exception) -> JSONResponse:
    if not isinstance(exc, StarletteHTTPException):  # pragma: no cover - defensive
        return await _handle_unexpected_error(request, exc)

    message = (
        exc.detail if isinstance(exc.detail, str) else "The request could not be served."
    )
    return JSONResponse(
        status_code=exc.status_code,
        content=build_error_payload(
            code=_STATUS_CODE_NAMES.get(exc.status_code, "http_error"),
            message=message,
            request_id=_request_id(request),
        ),
        headers=getattr(exc, "headers", None),
    )


async def _handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
    # Log the traceback server-side, never to the client.
    logger.error(
        "Unhandled error on %s %s (request_id=%s)",
        request.method,
        request.url.path,
        _request_id(request),
        exc_info=exc,
    )
    return JSONResponse(
        status_code=500,
        content=build_error_payload(
            code="internal_error",
            message=_UNEXPECTED_ERROR_MESSAGE,
            request_id=_request_id(request),
        ),
    )


def register_exception_handlers(app: FastAPI) -> None:
    """Install handlers so every error path returns the shared envelope."""
    app.add_exception_handler(ArcanaError, _handle_arcana_error)
    app.add_exception_handler(RequestValidationError, _handle_validation_error)
    app.add_exception_handler(StarletteHTTPException, _handle_http_exception)
    app.add_exception_handler(Exception, _handle_unexpected_error)
