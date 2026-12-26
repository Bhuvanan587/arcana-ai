"""Provider adapters and the factory that registers them.

Vendor-specific request formatting lives only in this package; operation
services depend on the ``AIProvider`` protocol in ``app.services.provider``.
"""

from __future__ import annotations

from app.services.providers.factory import create_provider
from app.services.providers.openai_compatible import (
    OpenAICompatibleProvider,
    ProviderConfig,
)

__all__ = ["OpenAICompatibleProvider", "ProviderConfig", "create_provider"]
