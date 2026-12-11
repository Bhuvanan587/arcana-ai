# ARCANA — Where code changes form

A premium AI Code Intelligence workspace. **Day 2** makes the frontend fully
interactive: editable six-language Monaco workspace, operation-specific
configuration for **Illuminate**, **Prove** and **Transmute**, typed request
preparation, validation, loading states and a BYOK provider settings preview.

> The frontend is unchanged since Day 2. Day 3 adds a tested FastAPI foundation
> in [`backend/`](backend/README.md): it validates all three operations and
> returns HTTP 501 until an AI provider is integrated. The UI is not wired to it
> yet, so **Generate** still validates locally and reports honestly that AI
> processing arrives in a future integration phase.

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

## Day 2 limitations

- No AI generation (by design); the output editor stays empty until the AI
  integration phase.
- Copy / Download are wired and tested at component level but remain disabled
  while no output exists.
- Compare is intentionally disabled and marked **Soon**.
- Provider settings are an interface preview: Test Connection and Save show
  honest notices, and credentials are never persisted or transmitted.
- Nothing survives a page refresh.

## Backend (Day 3)

The FastAPI foundation lives in [`backend/`](backend/README.md) with its own
virtual environment, configuration and test suite.

```bash
cd backend
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000   # Swagger at http://localhost:8000/docs
pytest                                       # 109 tests
```

Endpoints: `GET /api/v1/health`, `POST /api/v1/document`, `POST /api/v1/tests`,
`POST /api/v1/port`. They validate requests and intentionally return HTTP 501
until an AI provider is integrated; the frontend does not call them yet.

## Next steps (Day 3 candidates)

- Add the backend relay and connect a provider for real generation.
- Stream output into the output editor with cancellation and retry.
- Persist workspace state and recent snippets.
- Enable Compare (Monaco diff editor) once real output exists.
- Add Playwright E2E coverage for the real Monaco editors.

