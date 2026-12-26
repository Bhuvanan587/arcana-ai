"""Verified DeepRelay defaults.

These values were taken from the live DeepRelay documentation and the public
model catalog (``GET https://api.deeprelay.ai/v1/models``) rather than guessed:

* Base URL: ``https://api.deeprelay.ai/v1`` (OpenAI-compatible surface)
* Chat completions: ``POST /v1/chat/completions``
* Authentication: ``Authorization: Bearer deeprelay_live_...``
* Chat model id: ``deeprelay/deepseek-v4.1-flash``

Every value can be overridden through ``ARCANA_AI_BASE_URL`` and
``ARCANA_AI_MODEL``; the API key is never defaulted and must be supplied
through ``ARCANA_AI_API_KEY``.
"""

from __future__ import annotations

#: Verified DeepRelay OpenAI-compatible base URL.
DEEPRELAY_BASE_URL = "https://api.deeprelay.ai/v1"

#: Verified chat model identifier listed by the live DeepRelay catalog.
DEEPRELAY_DEFAULT_MODEL = "deeprelay/deepseek-v4.1-flash"

#: Provider name reported by ``/api/v1/health``.
DEEPRELAY_PROVIDER_NAME = "deeprelay"
