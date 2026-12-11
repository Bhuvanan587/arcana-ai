"""ASGI middleware: request correlation ids and payload-size protection.

Middleware only logs method, path, status, duration and request id. Request
bodies, headers and credentials are never logged.
"""

from __future__ import annotations

import logging
import time
import uuid
from typing import Any

from starlette.datastructures import Headers, MutableHeaders
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.api.error_handlers import build_error_payload

logger = logging.getLogger(__name__)

REQUEST_ID_HEADER = "X-Request-ID"


class RequestContextMiddleware:
    """Assign a request id, echo it in a header and log timing information."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request_id = uuid.uuid4().hex
        state: dict[str, Any] = scope.setdefault("state", {})
        state["request_id"] = request_id
        started = time.perf_counter()
        status_code: int | None = None

        async def send_with_request_id(message: Message) -> None:
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = message["status"]
                MutableHeaders(scope=message).setdefault(
                    REQUEST_ID_HEADER, request_id
                )
            await send(message)

        await self.app(scope, receive, send_with_request_id)

        duration_ms = (time.perf_counter() - started) * 1000
        logger.info(
            "%s %s -> %s in %.1f ms (request_id=%s)",
            scope.get("method", ""),
            scope.get("path", ""),
            status_code if status_code is not None else "-",
            duration_ms,
            request_id,
        )


class BodySizeLimitMiddleware:
    """Reject declared request bodies above ``max_body_bytes`` with HTTP 413.

    This is a coarse defence against hostile payloads; per-field limits are
    enforced by the schemas with a 422 response.
    """

    def __init__(self, app: ASGIApp, max_body_bytes: int) -> None:
        self.app = app
        self.max_body_bytes = max_body_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        declared_length = _declared_content_length(scope)
        if declared_length is not None and declared_length > self.max_body_bytes:
            request_id = scope.get("state", {}).get("request_id")
            logger.warning(
                "Rejected oversized request body of %s bytes (limit %s, request_id=%s)",
                declared_length,
                self.max_body_bytes,
                request_id,
            )
            response = JSONResponse(
                status_code=413,
                content=build_error_payload(
                    code="payload_too_large",
                    message=(
                        "Request body must not exceed "
                        f"{self.max_body_bytes} bytes."
                    ),
                    request_id=request_id,
                ),
            )
            await response(scope, receive, send)
            return

        await self.app(scope, receive, send)


def _declared_content_length(scope: Scope) -> int | None:
    raw_value = Headers(scope=scope).get("content-length")
    if raw_value is None:
        return None
    try:
        return int(raw_value)
    except ValueError:
        return None
