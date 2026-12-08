# ARCANA — Project Status

**Last updated:** Day 2 — Frontend Functionality (2026-08-12)

## Current stage

Day 2 is **complete**. The Day 1 interface is now fully interactive: language
switching, operation configuration, validation, request preparation, settings
and feedback all work locally. No backend, no AI provider, no API request and
no fabricated code exist in this build.

> ARCANA validates configurations locally and reports honestly that AI
> processing will be enabled in a future integration phase.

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

## Verification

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

## Next — Day 3 candidates

1. Backend relay + versioned request/response contracts for the three operations.
2. Wire BYOK provider configuration to a server-side credential flow (never
   browser storage) and implement real connection tests.
3. Stream generated output into the output editor, with cancellation, retry and
   error states.
4. Persist workspace state and recent snippets (explicitly opt-in).
5. Enable the Compare (Monaco diff) view once real output exists.
6. Add Playwright E2E coverage for the real Monaco editors.
7. Validate/lint generated output before enabling download.

