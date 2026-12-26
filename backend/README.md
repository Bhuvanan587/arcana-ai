# ARCANA Backend — Day 4 AI Provider Integration

FastAPI backend for the ARCANA code-intelligence workspace. Day 4 registers a
shared, provider-independent AI adapter behind the existing `AIProvider`
protocol and wires the frontend to it. **No code execution, no database and no
authentication** exist yet.

> An unconfigured deployment validates requests and answers **HTTP 501** with a
> structured error envelope. ARCANA never fabricates output.

## Stack

- Python 3.12
- FastAPI 0.115 + Starlette
- Pydantic v2 + pydantic-settings
- HTTPX (async client for the provider)
- Uvicorn
- Pytest + HTTPX (FastAPI `TestClient`)

## Architecture

```
backend/
  app/
    main.py                 # app factory, CORS, middleware, error handlers, lifespan
    api/
      dependencies.py       # service factories + AI provider injection point
      error_handlers.py     # one JSON error envelope for every failure
      middleware.py         # request id/timing + payload-size guard
      routes/
        health.py           # GET  /api/v1/health
        document.py         # POST /api/v1/document   (Illuminate)
        tests.py            # POST /api/v1/tests      (Prove)
        port.py             # POST /api/v1/port       (Transmute)
    core/
      config.py             # env-driven Settings + provider config + cached get_settings()
      domain.py             # languages, frameworks, styles, preferences + compatibility
      exceptions.py         # client-safe exception hierarchy
    schemas/
      common.py             # enums, request base, error/response/health models
      documentation.py      # DocumentationRequest
      testing.py            # TestGenerationRequest
      porting.py            # CodePortingRequest
    services/
      provider.py           # AIProvider protocol + GenerationResult (the seam)
      base.py               # shared provider handling and response mapping
      documentation.py      # DocumentationService
      test_generation.py    # TestGenerationService
      code_porting.py       # CodePortingService
      prompts/              # provider-neutral prompt builders (Day 4)
        shared.py           # system prompt + JSON output contract
        illuminate.py       # Illuminate prompt
        prove.py            # Prove prompt
        transmute.py        # Transmute prompt
      providers/            # vendor adapters (Day 4)
        openai_compatible.py  # the only module that shapes vendor requests
        deeprelay.py          # verified DeepRelay defaults
        factory.py            # settings -> shared provider (or None)
        errors.py             # provider error -> existing envelope mapping
  tests/                    # pytest suite (150 tests)
  requirements.txt
  .env.example
  pytest.ini
```

### Provider architecture (Day 4)

```
route -> service -> AIProvider protocol        <- vendor-free
                         ^
                         |
     OpenAICompatibleProvider (providers/openai_compatible.py)
                         |
                    httpx.AsyncClient  ->  POST {base_url}/chat/completions
```

* One `OpenAICompatibleProvider` is created for the whole process in the
  lifespan handler and published on `app.state.ai_provider`. Every request
  reuses its pooled `httpx.AsyncClient`; the client is closed in the lifespan
  `finally` block.
* Vendor request formatting (payload keys, auth header, response shape) lives
  **only** in `providers/openai_compatible.py`. Routes and operation services
  never import a vendor module.
* Operation services keep the existing signature: they call
  `provider.generate_documentation(request)` and receive a `GenerationResult`.
* Prompts are built by `services/prompts/*` from the validated request and the
  centralized `core/domain.py` vocabulary, so the same prompt works for any
  OpenAI-compatible provider.

### Provider configuration

Environment variables (all prefixed `ARCANA_`; see `.env.example`):

| Variable | Purpose | Default |
| -------- | ------- | ------- |
| `ARCANA_AI_PROVIDER` | `none` \| `deeprelay` \| `openai-compatible` | `none` |
| `ARCANA_AI_BASE_URL` | OpenAI-compatible base URL | `https://api.deeprelay.ai/v1` (deeprelay) |
| `ARCANA_AI_API_KEY` | **server-side credential** (never logged/returned) | — |
| `ARCANA_AI_MODEL` | Model id | `deeprelay/deepseek-v4.1-flash` (deeprelay) |
| `ARCANA_AI_TIMEOUT` | Upstream timeout (seconds) | `60` |
| `ARCANA_AI_MAX_OUTPUT_TOKENS` | `max_completion_tokens` | `8192` |
| `ARCANA_AI_TEMPERATURE` | Sampling temperature | `0.2` |
| `ARCANA_AI_TOP_P` | Nucleus sampling (optional) | — |
| `ARCANA_AI_REASONING_EFFORT` | Optional reasoning effort | provider default |

The DeepSeek/DeepRelay defaults (`https://api.deeprelay.ai/v1`,
`deeprelay/deepseek-v4.1-flash`) were taken from the live DeepRelay model
catalog, not guessed; override them with the variables above.

The **unconfigured state** is the default: `ARCANA_AI_PROVIDER=none` makes
`create_provider` return `None`, so operations answer HTTP 501. Enabling a
provider with a missing API key or an unknown name raises a
`ProviderConfigurationError` at startup rather than at request time.

### Output contract and validation

The prompt asks the model for a JSON envelope
`{"code", "explanation", "warnings"}`. The adapter parses it tolerantly:

* JSON envelope (optionally wrapped in prose or a code fence) → code,
  explanation, warnings;
* plain code (with or without a markdown fence) → treated as code with no
  explanation;
* empty/whitespace/null content → `provider_empty_response` (HTTP 502);
* malformed JSON or missing `choices` → `provider_invalid_response` (502);
* refusal / `content_filter` → `provider_content_filtered` (502);
* `finish_reason="length"` → partial code returned **plus** a truncation warning.

Generated code is never executed.

### Error mapping

Provider failures reuse the shared error envelope:

| Condition | HTTP | `code` |
| --------- | ---- | ------ |
| Invalid request | 422 | `validation_error` (unchanged) |
| Provider not configured | 501 | `operation_not_implemented` |
| Authentication failure (401/403) | 502 | `provider_authentication_failed` |
| Upstream error / unreachable | 502 | `provider_upstream_error` |
| Invalid / empty / filtered response | 502 | `provider_invalid_response` / `provider_empty_response` / `provider_content_filtered` |
| Timeout | 504 | `provider_timeout` |
| Rate limit (429) | 429 | `provider_rate_limited` |
| Unexpected internal error | 500 | `internal_error` |

`request_id` is preserved from the middleware. Error messages never contain the
API key, authorization headers, upstream bodies or user source code. No retries
are attempted in this milestone.


Layering: routes (HTTP only) → services (domain logic, FastAPI-free) → schemas
(validation) → core (configuration + domain vocabulary). Rules such as which
framework fits which language live **once** in `core/domain.py` and are shared by
schemas, services and the health endpoint.

### AI provider seam (Day 4)

Services accept an optional `AIProvider` (`app/services/provider.py`). Routes
resolve services from `app/api/dependencies.py`, which reads
`app.state.ai_provider`. The `lifespan` handler now constructs the shared
`OpenAICompatibleProvider` from settings (`services/providers/factory.py`) and
assigns it there — no route changes were needed. When no provider is
configured, services raise `OperationNotImplementedError` (HTTP 501).

## Installation

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # optional; defaults already cover local dev
```

## Running the server

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

- Health: http://localhost:8000/api/v1/health
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- OpenAPI JSON: http://localhost:8000/openapi.json

`GET /` redirects to `/docs`.

## Configuration

All settings come from environment variables prefixed `ARCANA_` (or
`backend/.env`). Nothing is hardcoded and no secret is read in this phase.

| Variable | Default | Purpose |
| -------- | ------- | ------- |
| `ARCANA_APP_NAME` | `ARCANA API` | Title shown in health metadata and OpenAPI |
| `ARCANA_APP_VERSION` | `0.3.0` | Reported version |
| `ARCANA_API_V1_PREFIX` | `/api/v1` | Router prefix |
| `ARCANA_DEBUG` | `false` | Debug flag reported by `/health` |
| `ARCANA_LOG_LEVEL` | `INFO` | Root log level |
| `ARCANA_ALLOWED_ORIGINS` | `http://localhost:5173`, `http://127.0.0.1:5173` | CORS origins (JSON list or comma-separated) |
| `ARCANA_MAX_SOURCE_CODE_LENGTH` | `100000` | Max characters in `source_code` (HTTP 422 above) |
| `ARCANA_MAX_REQUEST_BODY_BYTES` | `1048576` | Body cap (HTTP 413 above) |

Startup fails loudly if `max_request_body_bytes < max_source_code_length` or an
origin lacks an `http(s)://` scheme.

## Supported vocabulary

Languages (case-normalized, `C++`/`golang`/`js`/`ts` aliases accepted):
`python`, `javascript`, `typescript`, `java`, `cpp`, `go`.

| Language | Test frameworks |
| -------- | --------------- |
| python | `pytest`, `unittest` |
| javascript | `jest`, `vitest` |
| typescript | `vitest`, `jest` |
| java | `junit` |
| cpp | `googletest`, `catch2` |
| go | `go-test` (`testing`, `go testing` accepted) |

Documentation styles: `standard` (all languages), `google` and `numpy` (Python
only), `jsdoc` (JavaScript / TypeScript only). Levels: `minimal`, `detailed`.

Test preferences: `basic`, `edge_cases`, `boundary_conditions`, `invalid_inputs`.
The frontend spellings (`edge-cases`, `boundary`, `invalid-input`) are accepted
too; at least one preference is required.

## Endpoints

### `GET /api/v1/health`

```json
{
  "status": "ok",
  "service": "ARCANA API",
  "version": "0.3.0",
  "api_version": "v1",
  "debug": false,
  "supported_languages": ["python", "javascript", "typescript", "java", "cpp", "go"],
  "operations": {
    "documentation": "not_implemented",
    "tests": "not_implemented",
    "porting": "not_implemented"
  },
  "max_source_code_length": 100000
}
```

### `POST /api/v1/document` — Illuminate

```bash
curl -X POST http://localhost:8000/api/v1/document \
  -H 'Content-Type: application/json' \
  -d '{
    "source_code": "def add(a: int, b: int) -> int:\n    return a + b\n",
    "source_language": "python",
    "documentation_style": "google",
    "documentation_level": "detailed"
  }'
```

### `POST /api/v1/tests` — Prove

```bash
curl -X POST http://localhost:8000/api/v1/tests \
  -H 'Content-Type: application/json' \
  -d '{
    "source_code": "def add(a: int, b: int) -> int:\n    return a + b\n",
    "source_language": "python",
    "testing_framework": "pytest",
    "test_preferences": ["basic", "edge_cases"]
  }'
```

### `POST /api/v1/port` — Transmute

```bash
curl -X POST http://localhost:8000/api/v1/port \
  -H 'Content-Type: application/json' \
  -d '{
    "source_code": "def add(a: int, b: int) -> int:\n    return a + b\n",
    "source_language": "python",
    "target_language": "go"
  }'
```

With a provider configured, valid operation requests return **HTTP 200**:

```json
{
  "status": "completed",
  "operation": "documentation",
  "generated_code": "\"\"\"Return the sum of two integers.\"\"\"\ndef add(a: int, b: int) -> int:\n    return a + b\n",
  "explanation": "Added a Google-style docstring.",
  "warnings": []
}
```

An **unconfigured** deployment (the default) answers **HTTP 501**:

```json
{
  "error": {
    "code": "operation_not_implemented",
    "message": "Documentation generation is not implemented yet. ARCANA validated the request, but no AI provider is integrated in this phase, so no code was generated.",
    "request_id": "6f1c...",
    "details": []
  }
}
```

### Frontend compatibility

The Day 2 frontend emits camelCase payloads. Both conventions are accepted:

| Canonical | Frontend alias |
| --------- | -------------- |
| `source_code` | `sourceCode` |
| `source_language` | `sourceLanguage`, `sourceLanguageId` |
| `documentation_style` | `documentationStyle` |
| `documentation_level` | `documentationLevel` |
| `testing_framework` | `testFramework`, `testingFramework` |
| `test_preferences` | `testPreferences` |
| `target_language` | `targetLanguage`, `targetLanguageId` |

Responses always use the canonical snake_case contract. Unknown fields are
rejected with HTTP 422.

### Operation response model

When a provider integrates, successes use:

```json
{
  "status": "completed",
  "operation": "documentation",
  "generated_code": "...",
  "explanation": "...",
  "warnings": []
}
```

`generated_code` is optional so unimplemented phases never return invented code.

## Error handling

Every non-2xx response shares one envelope:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Request validation failed.",
    "request_id": "…",
    "details": [{"field": "source_language", "message": "Input should be …", "type": "enum"}]
  }
}
```

| Status | Code | When |
| ------ | ---- | ---- |
| 413 | `payload_too_large` | Declared body above `max_request_body_bytes` |
| 422 | `validation_error` | Unknown/invalid fields, empty or oversized source, bad combinations |
| 422 | `unsupported_documentation_style` / `incompatible_test_framework` / `identical_languages` | Service-level guards |
| 404 / 405 | `not_found` / `method_not_allowed` | Routing errors |
| 501 | `operation_not_implemented` | Valid request, no AI provider |
| 500 | `internal_error` | Unexpected failure; generic message only |

`X-Request-ID` is returned on every response and mirrored in error bodies. Logs
contain method, path, status, duration and request id — never bodies, headers,
credentials or full source code.

## Tests

```bash
cd backend
source .venv/bin/activate
pytest            # 150 tests
```

Coverage: health metadata, CORS (allowed/unknown origins, preflight, errors),
documentation validation (languages, styles, levels, empty/oversized source,
style/language compatibility), test generation (all valid and invalid
framework/language pairs, preference validation), porting (valid pairs,
identical languages, unsupported languages), error envelope consistency, 413
body cap, 500 sanitisation, configuration parsing, and service/provider
injection — plus the Day 4 provider suite.

Day 4 tests (all offline, mocked HTTP transport — no paid calls):

- `test_provider_openai_compatible.py` — request shape (URL, auth header, model,
  messages, parameters), JSON-envelope and plain-code parsing, fenced-code
  unwrapping, truncation warnings, empty/null/malformed/refusal responses,
  401/402/429/503 mapping, timeout and connection failures.
- `test_provider_config.py` — unconfigured default, disabled provider names,
  DeepRelay defaults and overrides, missing-key and unknown-provider errors,
  secret never exposed in `repr`.
- `test_operation_provider_integration.py` — all three routes through the
  injected provider, `/health` live status, 429/502/504 envelope mapping,
  and a log-capture test proving the API key and source code never appear in
  logs or error bodies.
- `test_prompts.py` — prompt builders carry the selected style, depth,
  framework, coverage preferences and both languages.

## Manual integration check

```bash
cd backend
export ARCANA_AI_PROVIDER=deeprelay
export ARCANA_AI_API_KEY=deeprelay_live_...     # never commit this
uvicorn app.main:app --port 8000
curl -s http://localhost:8000/api/v1/health | jq .operations
```

With valid credentials, the three operation endpoints return HTTP 200 with real
generated code. Without them, they return HTTP 501.

## Static checks

```bash
python -m compileall -q app tests
python -c "from app.main import app; print('import ok')"
```

## Limitations (by design, Day 4)

- **Credentials are server-side only.** One deployment-wide provider key from
  the environment; no per-user BYOK storage or browser credential flow.
- **No database, persistence or authentication.** No request history.
- **No code execution, sandboxing or output validation.** Generated code is
  returned as text and is never run or compiled.
- **No retries and no streaming.** A single request/response per operation.
- **Provider scope:** OpenAI-compatible chat completions only (DeepRelay/DeepSeek
  and any other OpenAI-compatible endpoint); Anthropic-native and Google-native
  APIs are not wired.
- **Rate limiting is upstream only** — ARCANA does not throttle requests itself.

