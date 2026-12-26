# ARCANA — Where code changes form

A premium AI Code Intelligence workspace. **Day 4** connects the interactive
six-language Monaco workspace to a real FastAPI backend backed by a shared,
provider-independent AI adapter (DeepRelay/DeepSeek by default). **Illuminate**,
**Prove** and **Transmute** now send typed requests to the backend and populate
the output editor with real generated code.

> The Day 1–3 history is intact. Day 4 adds the provider adapter
> ([`backend/README.md`](backend/README.md)), the frontend API client, real
> loading/success/failure states, and a full mocked-transport test suite.
> A deployment with no provider configured still answers HTTP 501 and the UI
> reports that honestly — ARCANA never fabricates output.

## Tech stack

- React 18 + TypeScript (strict mode)
- Vite 5
- Tailwind CSS 3 with CSS-variable design tokens
- Monaco Editor via `@monaco-editor/react` (bundled locally — no CDN dependency)
- Lucide React icons
- Locally hosted Inter + JetBrains Mono (via Fontsource)
- Vitest + React Testing Library for tests

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
```

The frontend calls the backend at `http://localhost:8000/api/v1` by default.
Override it with `VITE_ARCANA_API_BASE_URL` (see the root `.env.example`).

Start the backend (with a provider configured) to enable real generation:

```bash
cd backend
source .venv/bin/activate
export ARCANA_AI_PROVIDER=deeprelay
export ARCANA_AI_API_KEY=deeprelay_live_...   # never commit this
uvicorn app.main:app --reload --port 8000
```

Without a configured provider the backend answers HTTP 501 and the UI reports
that honestly.

### Quality commands

```bash
npm run typecheck  # tsc --noEmit (strict)
npm test           # Vitest + React Testing Library
npm run test:watch # watch mode
npm run build      # typecheck + production build
npm run preview    # serve the production build
```

## Project structure

```
src/
  components/
    layout/
      Header.tsx          # logo, wordmark, status, version, settings
      Footer.tsx          # tagline + honest scope note
    editor/
      CodeWorkspace.tsx   # two-column editor grid (stacks on mobile)
      SourceEditor.tsx    # editable Monaco + language/sample/clear controls
      OutputEditor.tsx    # read-only output + empty state + copy/download
      EditorLoading.tsx   # quiet editor loading placeholder
      editorOptions.ts    # shared Monaco editor options
    operations/
      OperationSelector.tsx        # operation section heading + card grid
      OperationCard.tsx            # selectable operation card
      OperationSettings.tsx        # active operation configuration panel
      IlluminateSettingsPanel.tsx  # documentation style + depth
      ProveSettingsPanel.tsx       # framework + test preferences
      TransmuteSettingsPanel.tsx   # source → target language selection
      ActionBar.tsx                # validation, request summary, Generate
      operationIcons.ts            # shared operation iconography
    settings/
      SettingsModal.tsx   # BYOK provider interface (UI only)
    ui/
      LanguageSelector.tsx   # styled native language select
      ChoiceGroup.tsx        # accessible single-select option cards
      ChipChecklist.tsx      # multi-select preference chips
      Modal.tsx              # accessible dialog primitive
      ConfirmDialog.tsx      # unsaved-source confirmation
      Toast.tsx              # transient system notifications
  hooks/
    useToast.ts              # auto-dismissing toast controller
    useClipboard.ts          # clipboard helper with copied feedback
    useGenerationController.ts  # shared validation / request / loading state
    useByokSettings.ts       # in-memory provider settings state
  services/
    monacoEnvironment.ts  # local Monaco workers + loader configuration
    monacoTheme.ts        # custom "arcana-obsidian" editor theme
    download.ts           # blob download + conventional output file naming
    generation.ts         # validation + typed request builders
    apiClient.ts          # typed backend client (Day 4)
  types/index.ts
  data/
    languages.ts        # six languages, samples, test frameworks
    documentation.ts    # documentation styles + levels
    testFrameworks.ts   # test frameworks + coverage preferences
    providers.ts        # BYOK provider presets
    operations.ts       # the three operation definitions
  test/setup.tsx        # jsdom setup + Monaco test double
  styles/index.css      # tokens, base styles, component utilities
  App.tsx
  main.tsx
```

## Supported languages

Python · JavaScript · TypeScript · Java · C++ · Go

Each language defines its Monaco id, file extension, conventional file name,
starter sample and relevant test frameworks in one centralized configuration.
Selecting a source language instantly updates highlighting, the file indicator
and — when the editor is untouched — the starter sample.

## Operation configuration

| Operation | Configuration |
| --------- | ------------- |
| Illuminate | Documentation style (Standard/Google/NumPy/JSDoc where applicable) and depth (Minimal/Detailed) |
| Prove | Language-appropriate framework plus multi-select coverage preferences |
| Transmute | Target language (exactly one, never equal to the source) |

Requests are assembled as typed `IlluminateRequest`, `ProveRequest` and
`TransmuteRequest` objects and validated locally. Nothing is transmitted.

## Day 4 frontend integration

- `src/services/apiClient.ts` posts the three typed requests to `/document`,
  `/tests` and `/port`, parses the success envelope into
  `{generatedCode, explanation, warnings}`, and maps every `{error: {...}}`
  envelope to a typed `GenerationApiError` (status, code, requestId, details).
- `useGenerationController` performs the real async call with an injectable
  requester seam, blocks duplicate submissions while a request is in flight,
  aborts on unmount, and publishes `idle → preparing → succeeded | failed`.
- A successful response populates the output Monaco editor; the empty state,
  copy and download remain disabled until real output exists.
- The ActionBar surfaces the explanation, any warnings, and mapped errors.
- No state-management library, no localStorage/sessionStorage, no credentials in
  the browser.

## Current limitations (Day 4)

- **Credentials are server-side only.** The provider key is configured through
  backend environment variables; the Settings dialog is still an in-memory
  preview and never transmits a key.
- No streaming or cancellation from the UI; one complete request per Generate.
- Nothing is persisted — refreshing discards source, settings and output.
- Generated code is returned as text and never executed or validated.
- Compare remains disabled and marked **Soon**.

## Backend (Day 4)

The FastAPI backend lives in [`backend/`](backend/README.md) with its own
virtual environment, configuration, provider adapter and test suite.

```bash
cd backend
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000   # Swagger at http://localhost:8000/docs
pytest                                       # 150 tests
```

Endpoints: `GET /api/v1/health`, `POST /api/v1/document`, `POST /api/v1/tests`,
`POST /api/v1/port`. With a provider configured they return real generated
code; unconfigured deployments return HTTP 501.

## Next steps

- Stream output into the output editor with cancellation.
- Add a deliberate, security-reviewed BYOK flow (never browser-stored keys).
- Persist workspace state and recent snippets.
- Enable Compare (Monaco diff editor).
- Add Playwright E2E coverage for the real Monaco editors.

