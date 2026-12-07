# ARCANA — Where code changes form

A premium AI Code Intelligence workspace. **Day 1** delivers the frontend foundation:
an obsidian-and-violet developer workstation with a dual Monaco editor workspace and the
three ARCANA operations — **Illuminate**, **Prove** and **Transmute**.

> Day 1 is intentionally frontend-only. No backend, no AI provider, no API calls.
> The **Generate** button reports honestly that AI processing arrives in a future phase.

## Tech stack

- React 18 + TypeScript (strict mode)
- Vite 5
- Tailwind CSS 3 with CSS-variable design tokens
- Monaco Editor via `@monaco-editor/react` (bundled locally — no CDN dependency)
- Lucide React icons
- Locally hosted Inter + JetBrains Mono (via Fontsource)

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
```

### Quality commands

```bash
npm run typecheck  # tsc --noEmit (strict)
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
      OutputEditor.tsx    # read-only output + empty state + copy/download/compare
      EditorLoading.tsx   # quiet editor loading placeholder
      editorOptions.ts    # shared Monaco editor options
    operations/
      OperationSelector.tsx  # operation section heading + card grid
      OperationCard.tsx      # selectable operation card
      ActionBar.tsx          # target selector (Transmute) + Generate
    ui/
      LanguageSelector.tsx   # styled native language select
      Toast.tsx              # transient system notifications
  hooks/
    useToast.ts         # auto-dismissing toast controller
    useClipboard.ts     # clipboard helper with copied feedback
  services/
    monacoEnvironment.ts  # local Monaco workers + loader configuration
    monacoTheme.ts        # custom "arcana-obsidian" editor theme
    download.ts           # blob download + output file naming
  types/index.ts
  data/
    languages.ts        # six supported languages
    sampleCode.ts       # sample snippet per language
    operations.ts       # the three operation definitions
  styles/index.css      # tokens, base styles, component utilities
  App.tsx
  main.tsx
```

## Supported languages

Python · JavaScript · TypeScript · Java · C++ · Go

Selecting a source language instantly updates Monaco highlighting, and the file
indicator. In **Transmute**, the target selector appears; the current source language
is disabled as a target so source and target can never collide (changing the source
onto the target auto-adjusts the target).

## Design tokens

| Token             | Value     |
| ----------------- | --------- |
| Main background   | `#09090D` |
| Secondary bg      | `#101016` |
| Panel background  | `#14141D` |
| Elevated surface  | `#1A1A25` |
| Primary accent    | `#8B5CF6` |
| Secondary accent  | `#6366F1` |
| Main text         | `#F4F4F8` |
| Secondary text    | `#9696A8` |
| Borders           | `#282834` |

## Day 1 limitations

- No AI generation (by design); output editor stays empty until Day 2+.
- Copy / Download are wired but only enable when output exists.
- Compare is intentionally disabled and marked **Soon**.

## Next steps (Day 2 candidates)

- Connect an AI provider and stream generation into the output editor.
- Enable Compare (Monaco diff editor) once real output exists.
- Persist workspace state and recent snippets.
- Add keyboard shortcuts (⌘/Ctrl + Enter to generate).
