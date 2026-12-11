"""Shared pytest fixtures for the ARCANA backend test suite."""

from __future__ import annotations

from collections.abc import Iterator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.main import create_app

PYTHON_SOURCE = (
    "def add(a: int, b: int) -> int:\n"
    '    """Return the sum of two integers."""\n'
    "    return a + b\n"
)


@pytest.fixture()
def app() -> FastAPI:
    """A fresh application instance per test (no shared mutable state)."""
    return create_app()


@pytest.fixture()
def client(app: FastAPI) -> Iterator[TestClient]:
    """Test client with the application lifespan enabled."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def client_without_server_exceptions(app: FastAPI) -> Iterator[TestClient]:
    """Test client that renders 500 responses instead of raising them."""
    with TestClient(app, raise_server_exceptions=False) as test_client:
        yield test_client


@pytest.fixture()
def python_source() -> str:
    return PYTHON_SOURCE
