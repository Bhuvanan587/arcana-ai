# ARCANA — Project Status

**Last updated:** Day 4 — AI Provider Integration & Frontend–Backend Connection

## Current stage

Day 4 is **complete**. The three operations now run through a shared,
provider-independent AI adapter registered on `app.state.ai_provider`, and the
React frontend talks to the FastAPI backend with real loading, success and
failure states. A configured DeepRelay/DeepSeek deployment returns real
generated code; an unconfigured deployment still answers HTTP 501 and the UI
says so honestly.

> Credentials remain server-side only. No fabricated output, no user code
> execution, no database, no authentication and no browser-stored keys.

## Completed — Day 4 (AI provider integration)

### Provider architecture

- `backend/app/services/providers/openai_compatible.py` — the only module that
  shapes vendor requests. One pooled `httpx.AsyncClient` is created per process
  and reused for every request; `aclose()` releases it during shutdown.
- `backend/app/services/providers/deeprelay.py` — verified DeepRelay defaults
  (`https://api.deeprelay.ai/v1`, `deeprelay/deepseek-v4.1-flash`) taken from
  the live model catalog, overridable through env vars.
- `backend/app/services/providers/factory.py` — resolves
  `ARCANA_AI_PROVIDER` (`none` default → HTTP 501; `deeprelay`;
  `openai-compatible`) into a shared provider or `None`.
- `backend/app/services/providers/errors.py` — provider failures mapped onto
  the existing `ArcanaError` envelope (502/504/429).
- `backend/app/services/prompts/` — provider-neutral prompt builders for
  Illuminate, Prove and Transmute, driven by the validated request and
  `core/domain.py`.
- `backend/app/main.py` lifespan constructs the provider once, logs only
  non-sensitive metadata, and closes the HTTP client on shutdown.
- `backend/app/api/routes/health.py` now reports `completed` when a provider is
  registered and `not_implemented` when unconfigured.

### Output contract and error handling

- Prompts request a JSON envelope `{code, explanation, warnings}`; the adapter
  parses it tolerantly and falls back to plain/fenced code.
- Empty, null, malformed, refused and content-filtered responses map to typed
  provider errors; `finish_reason="length"` returns partial code **plus** a
  truncation warning.
- Provider failures reuse the shared error envelope and preserve `request_id`:
  502 upstream/auth/invalid-response, 504 timeout, 429 rate limit, 501
  unconfigured. No retries in this milestone.
- API keys, authorization headers, upstream bodies and user source code are
  never logged or returned.

### Frontend integration

- `src/services/apiClient.ts` — typed client with a configurable base URL
  (`VITE_ARCANA_API_BASE_URL`, default `http://localhost:8000/api/v1`),
  endpoints `/document`, `/tests`, `/port`, success parsing and error-envelope
  mapping.
- `src/hooks/useGenerationController.ts` — real async request with an injectable
  requester seam, duplicate-submission guard, abort-on-unmount and
  `idle → preparing → succeeded | failed` states.
- `src/App.tsx` populates the output Monaco editor only from a real successful
  response; `ActionBar` surfaces explanation, warnings and mapped errors.
- No state-management library, no localStorage/sessionStorage, no credentials in
  the browser.

### Testing

- Backend: **150 tests** (109 Day 3 + 41 Day 4). New files:
  `test_provider_openai_compatible.py`, `test_provider_config.py`,
  `test_operation_provider_integration.py`, `test_prompts.py`. All offline with
  mocked HTTP transports — no paid calls.
- Frontend: **64 tests** (46 Day 2 + 18 Day 4). New files:
  `src/services/apiClient.test.ts`, `src/hooks/useGenerationController.test.tsx`;
  `src/App.test.tsx` extended for the real request flow.

### Verification (Day 4)

| Command | Result |
| ------- | ------ |
| `.venv/bin/python -m pytest -q` | 150 passed |
| `npm run typecheck` | Passes (strict) |
| `npm test` | 64 passed across 9 files |
| `npm run build` | Passes (Monaco bundled locally) |
| Live DeepRelay integration | All three endpoints returned HTTP 200 with real generated code; `/health` reported `completed`; API key absent from logs |

### Architectural decisions (Day 4)

- Default `ARCANA_AI_PROVIDER=none` keeps the honest 501 behaviour and the
  existing backend tests meaningful; a provider must be explicitly enabled.
- Prompts live in the service layer (provider-neutral); only the adapter knows
  the vendor payload shape, so another OpenAI-compatible service is a factory
  branch, not a route change.
- Truncated output returns partial code with a warning rather than discarding
  paid work.
- No retries: simpler, cheaper and deterministic for this milestone.

## Completed — Day 1 (foundation)

- React 18 + TypeScript (strict) + Vite 5 + Tailwind CSS 3.
- Locally bundled Monaco Editor with the custom `arcana-obsidian` theme.
- Obsidian-and-violet interface: header, dual editor workspace, operation cards,
  action bar, footer, toasts.
- Six supported languages with syntax highlighting and sample snippets.
- Browser-only copy/download helpers.

## Completed — Day 2 (frontend functionality)

### Editor workspace

- Source editor: editable, line numbers, six languages, dynamic highlighting,
  independent scrolling, minimap disabled, language-aware model path/extension,
  clear + insert-sample controls, "Edited" indicator for unsaved changes.
- Output editor: read-only, dynamic highlighting, independent scrolling,
  target-language indicator and conventional file name, empty state, copy and
  download actions (disabled until output exists).
- Keyboard shortcuts: `⌘/Ctrl + Enter` generates, `⌘/Ctrl + ,` opens settings;
  Monaco keeps its standard editing shortcuts.

### Language management

- Centralized `src/data/languages.ts`: display name, Monaco id, extension,
  conventional file name, sample code, supported test frameworks and default
  framework per language.
- Language switching updates highlighting, model path, file indicator and
  pristine sample immediately.
- Transmute has its own target-language selector; the source language option is
  disabled and source/target can never match (target auto-adjusts if needed).

### Operation configuration

- **Illuminate:** documentation style (Standard, Google, NumPy, JSDoc where
  applicable) + depth (Minimal, Detailed), with a live configuration
  description. Styles are filtered by language applicability.
- **Prove:** language-appropriate framework (pytest/unittest, Jest/Vitest,
  JUnit, GoogleTest/Catch2, Go `testing`) + multi-select preferences (basic,
  edge cases, boundary conditions, invalid input) with empty-selection
  validation.
- **Transmute:** source → target summary, target selector, concise conversion
  summary placeholder, identical-language validation.
- Operation panels mount only for the active operation, so target selection is
  hidden for Illuminate/Prove.

### Generation controller

- Shared `useGenerationController` for all three operations.
- Validates source + operation settings, builds typed request objects
  (`IlluminateRequest`, `ProveRequest`, `TransmuteRequest`), tracks
  `idle → preparing → awaiting-integration`, blocks duplicate submissions and
  shows the prepared request summary.
- Displays the honest "AI processing will be enabled in a future integration
  phase" message; never fabricates output.

### BYOK settings interface (UI only)

- Provider presets: DeepSeek, OpenAI, Anthropic, Google, Custom /
  OpenAI-compatible.
- Provider change updates endpoint and model defaults; endpoint, model and key
  remain editable.
- API key masked by default with show/hide control.
- Placeholder Test Connection and Save Configuration buttons with explicit
  "not wired yet" notices.
- Credentials live in memory only — no `localStorage`, no `sessionStorage`, no
  network calls, no fake success states.

### UX, accessibility and state

- Toast variants (info/success/warning/error), loading indicators, inline
  validation messages, error states and copy/download feedback.
- Unsaved-source confirmation before clearing or replacing modified code.
- Accessible dialogs (Escape, backdrop, focus trap, focus restore), radio /
  checkbox groups, labelled inputs, `aria-pressed` / `aria-busy` states.
- React hooks only: source, output, language, operation, settings and
  generation state stay separated; no state-management dependency added.

### Testing and tooling

- Vitest + React Testing Library + jsdom with a controlled Monaco test double.
- TypeScript checks cover tests and application code.

## Completed — Day 3 (backend foundation)

### Architecture

- `backend/app/main.py` app factory: versioned `/api/v1` routers, CORS, request
  context middleware, exception handlers and lifespan.
- Layering: routes (HTTP only) → services (FastAPI-independent domain logic) →
  schemas (Pydantic v2 validation) → core (settings + domain vocabulary).
- `backend/app/core/domain.py` is the single source of truth for the six
  languages, per-language test frameworks, documentation styles/levels and
  coverage preferences. Lookups are case- and separator-normalized, so `C++`,
  `c++`, `golang`, `testing` and `edge-cases` all resolve correctly.
- `backend/app/core/config.py` uses pydantic-settings with `ARCANA_*` env vars
  (app name/version, debug, CORS origins, max source length, body cap) plus
  `.env.example`. No secret is hardcoded.
- The three operation services accept an optional `AIProvider`
  (`services/provider.py`); routes resolve them through
  `app/api/dependencies.py`, which reads `app.state.ai_provider`. Day 4 can
  register a shared provider without touching the route layer.
- API contracts accept both the frontend's camelCase payloads (`sourceCode`,
  `sourceLanguageId`, `documentationStyle`, `testFramework`, `testPreferences`,
  `targetLanguageId`) and canonical snake_case; responses use snake_case.

### API endpoints

| Method | Path | Status |
| ------ | ---- | ------ |
| GET | `/api/v1/health` | Implemented — metadata, supported languages, operation status, limits |
| POST | `/api/v1/document` | Validated; returns HTTP 501 (no AI provider) |
| POST | `/api/v1/tests` | Validated; returns HTTP 501 (no AI provider) |
| POST | `/api/v1/port` | Validated; returns HTTP 501 (no AI provider) |

Swagger UI is served at `/docs`, ReDoc at `/redoc`, OpenAPI 3.1 at
`/openapi.json`.

### Validation rules

- Languages limited to Python, JavaScript, TypeScript, Java, C++ and Go.
- Documentation styles: `standard` everywhere; `google`/`numpy` for Python;
  `jsdoc` for JavaScript/TypeScript. Levels: `minimal`, `detailed`.
- Frameworks: Python → pytest/unittest; JS/TS → Jest/Vitest; Java → JUnit;
  C++ → GoogleTest/Catch2; Go → testing. Cross-language pairs return 422.
- At least one coverage preference is required (`basic`, `edge_cases`,
  `boundary_conditions`, `invalid_inputs`).
- Porting rejects identical source and target languages.
- Empty/whitespace source is rejected; source above
  `ARCANA_MAX_SOURCE_CODE_LENGTH` returns 422; declared bodies above
  `ARCANA_MAX_REQUEST_BODY_BYTES` return 413.
- Unknown payload fields are rejected (`extra="forbid"`).

### Error handling and observability

- One envelope for every non-2xx response:
  `{"error": {"code", "message", "request_id", "details"}}`.
- `X-Request-ID` on every response and mirrored in error bodies.
- Logs record method, path, status, duration and request id only — never request
  bodies, headers, credentials or full source code.
- Unexpected failures return a generic 500 message; tracebacks stay server-side.
- CORS allows `http://localhost:5173` and `http://127.0.0.1:5173` by default,
  configurable through `ARCANA_ALLOWED_ORIGINS`.

### Testing

- `backend/tests`: 109 pytest tests across `test_health`, `test_document`,
  `test_tests`, `test_port`, `test_errors`, `test_config`, `test_services`.
- Covers health metadata, CORS preflight/unknown origins/error responses, every
  valid and invalid language/framework pair, invalid styles/levels/preferences,
  identical languages, empty and oversized source, the 413 body cap, consistent
  error envelopes, 500 sanitisation, settings parsing and provider injection.

### Verification (Day 3)

| Command | Result |
| ------- | ------ |
| `.venv/bin/python -m compileall -q app tests` | Passes (no syntax/import errors) |
| `.venv/bin/python -m pytest -q` | 109 passed, 1 third-party deprecation warning |
| `uvicorn app.main:app --port 8011` | Starts cleanly; `GET /api/v1/health` → 200 |
| `GET /docs`, `GET /openapi.json` | 200; OpenAPI 3.1.0 lists all four endpoints |
| Live curl checks | Valid operations → 501 envelope; invalid framework / identical languages / empty source → 422; CORS preflight from `localhost:5173` → 200 |

### Dependencies added (Day 3)

`backend/requirements.txt`: `fastapi`, `uvicorn[standard]`, `pydantic`,
`pydantic-settings`, `pytest`, `httpx`, installed into `backend/.venv`
(Python 3.12). No runtime dependency was added to the frontend.

### Architectural decisions (Day 3)

- Unimplemented AI operations answer HTTP 501 with a structured error rather than
  fake output; `OperationResponse` keeps `generated_code` optional for the same
  reason.
- Domain rules live once in `core/domain.py` and are reused by schemas, services
  and `/health`, so validation cannot drift between layers.
- A provider protocol plus `app.state.ai_provider` keeps vendor code out of the
  route layer.
- Frontend camelCase keys are normalized by a shared request base class rather
  than duplicating schemas or maintaining per-field aliases.
- Two size limits: 422 for semantic source length, 413 for hostile bodies.
- Services stay FastAPI-free and raise client-safe domain exceptions for direct
  (non-HTTP) reuse.

## Verification — Day 1–2 (frontend)

| Command | Result |
| ------- | ------ |
| `npm run typecheck` | Passes (strict, no errors) |
| `npm test` | 46 tests across 7 files — all passing |
| `npm run build` | Passes (Monaco bundled locally, ~9.7 s) |
| `npm run dev` | Serves at http://localhost:5173 |

Test coverage highlights: source language switching, operation selection,
Transmute target validation, documentation settings, framework selection, test
preferences, empty-source validation, duplicate generation prevention, copy and
download interactions, settings form interactions, and no-storage/no-network
BYOK behaviour.

## Dependencies added (Day 2)

`vitest`, `jsdom`, `@testing-library/react`, `@testing-library/dom`,
`@testing-library/user-event`, `@testing-library/jest-dom` (dev dependencies
only). No runtime dependencies were added.

## Known limitations

- **No AI generation.** Pressing Generate validates and prepares a request,
  then explains that the AI integration phase is pending.
- The output editor therefore stays empty; copy/download enable only when output
  exists (wired and tested at component level).
- Compare view remains disabled and marked "Soon".
- Nothing is persisted: refreshing the page discards source, settings and
  prepared requests.
- Language switching only swaps code that is empty or still the pristine sample,
  protecting user edits by design.
- BYOK Test Connection / Save are interface placeholders; no provider handshake,
  credential validation or model discovery exists.
- Jest/Vitest coverage is component/integration level with Monaco mocked; the
  real editor is verified via the dev server/production build, not E2E.
- Test-file naming follows language conventions heuristically (e.g.
  `test_*.py`, `*_test.go`, `*Test.java`).
- Bundle size is dominated by Monaco and the TypeScript worker by design.
- **Backend operations return HTTP 501 (Day 3).** Documentation, test generation
  and porting validate fully but no AI provider is wired, so no output is
  produced and nothing is fabricated.
- The frontend is not connected to the backend yet: no API calls, no base URL
  configuration and no shared error mapping (Day 4).
- The backend has no persistence, authentication, rate limiting or provider
  credential handling; BYOK remains an in-memory UI preview.
- The 413 body cap depends on the declared `Content-Length`; chunked bodies are
  still constrained by the per-field source limit (422).
- `OperationResponse.status` already defines `completed`, but no success path
  exists until a provider is integrated.

## Next — Day 3 candidates (planned at Day 2 close)

1. Backend relay + versioned request/response contracts for the three operations.
2. Wire BYOK provider configuration to a server-side credential flow (never
   browser storage) and implement real connection tests.
3. Stream generated output into the output editor, with cancellation, retry and
   error states.
4. Persist workspace state and recent snippets (explicitly opt-in).
5. Enable the Compare (Monaco diff) view once real output exists.
6. Add Playwright E2E coverage for the real Monaco editors.
7. Validate/lint generated output before enabling download.

## Next — Day 4 requirements (backend ↔ frontend integration)

1. Implement a shared provider behind `AIProvider`
   (`backend/app/services/provider.py`), register it on `app.state.ai_provider`
   in the lifespan handler, and keep operation endpoints free of vendor SDKs.
2. Decide the BYOK/credential model: server-side environment or encrypted store.
   Credentials must never be logged, returned, or persisted in the browser.
3. Map provider failures (timeouts, rate limits, upstream errors) to
   `502`/`504`/`429` using the existing error envelope; keep 501 for
   unconfigured deployments and behind a feature flag until certified.
4. Add a small typed API client in `src/services/` pointing at
   `http://localhost:8000/api/v1` (configurable via Vite env), converting the
   frontend's camelCase requests to the documented contract and mapping
   `{error: {...}}` envelopes to toast/inline states.
5. Replace the "awaiting-integration" status in `useGenerationController` with
   real request states: loading, success (populate the output editor),
   cancelled, retryable error, and non-retryable validation error.
6. Add streaming or chunked delivery for long generations with cancellation and
   duplicate-submission protection; never fabricate partial output.
7. Extend backend tests: provider contract tests with a fake transport, timeout
   and retry behaviour, rate limiting, and an end-to-end test that exercises the
   injected provider through the routes.
8. Keep CORS restricted to local development origins and document the deployed
   origin list in `backend/.env.example`.

