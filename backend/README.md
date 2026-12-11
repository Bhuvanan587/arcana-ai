# ARCANA Backend — Day 3 Foundation

FastAPI backend for the ARCANA code-intelligence workspace. This phase delivers
architecture, validation, API contracts, error handling and tests — **no AI
provider, no code execution, no database and no authentication**.

> Valid operation requests are validated end-to-end, then answer **HTTP 501**
> with a structured error envelope. ARCANA never fabricates output.

## Stack

- Python 3.12
- FastAPI 0.115 + Starlette
- Pydantic v2 + pydantic-settings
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
      config.py             # env-driven Settings + cached get_settings()
      domain.py             # languages, frameworks, styles, preferences + compatibility
      exceptions.py         # client-safe exception hierarchy
    schemas/
      common.py             # enums, request base, error/response/health models
      documentation.py      # DocumentationRequest
      testing.py            # TestGenerationRequest
      porting.py            # CodePortingRequest
    services/
      provider.py           # AIProvider protocol + GenerationResult (Day 4 seam)
      base.py               # shared provider handling and response mapping
      documentation.py      # DocumentationService
      test_generation.py    # TestGenerationService
      code_porting.py       # CodePortingService
  tests/                    # pytest suite (109 tests)
  requirements.txt
  .env.example
  pytest.ini
```

Layering: routes (HTTP only) → services (domain logic, FastAPI-free) → schemas
(validation) → core (configuration + domain vocabulary). Rules such as which
framework fits which language live **once** in `core/domain.py` and are shared by
schemas, services and the health endpoint.

### AI provider seam (Day 4)

Services accept an optional `AIProvider` (`app/services/provider.py`). Routes
resolve services from `app/api/dependencies.py`, which reads
`app.state.ai_provider`. Adding a provider later means constructing it in the
`lifespan` handler — no route changes. Until then services raise
`OperationNotImplementedError` (HTTP 501).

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

Valid operation requests return **HTTP 501**:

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
pytest            # 109 tests
```

Coverage: health metadata, CORS (allowed/unknown origins, preflight, errors),
documentation validation (languages, styles, levels, empty/oversized source,
style/language compatibility), test generation (all valid and invalid
framework/language pairs, preference validation), porting (valid pairs,
identical languages, unsupported languages), error envelope consistency, 413
body cap, 500 sanitisation, configuration parsing, and service/provider
injection.

## Static checks

```bash
python -m compileall -q app tests
python -c "from app.main import app; print('import ok')"
```

## Limitations (by design, Day 3)

- No AI generation: operation endpoints return HTTP 501.
- No database, persistence or authentication.
- No code execution, sandboxing or output validation.
- No secrets: BYOK credentials are a Day 4+ server-side concern.
- The frontend is not yet wired to these endpoints (Day 4).
