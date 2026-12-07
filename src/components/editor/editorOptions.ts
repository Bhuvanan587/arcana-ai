import type { editor } from 'monaco-editor';

const sharedOptions: editor.IStandaloneEditorConstructionOptions = {
  fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  fontSize: 13,
  fontLigatures: true,
  lineHeight: 22,
  letterSpacing: 0.2,
  minimap: { enabled: false },
  lineNumbers: 'on',
  glyphMargin: false,
  folding: true,
  foldingHighlight: false,
  renderLineHighlight: 'all',
  scrollBeyondLastLine: false,
  smoothScrolling: true,
  cursorSmoothCaretAnimation: 'on',
  cursorBlinking: 'smooth',
  padding: { top: 16, bottom: 16 },
  tabSize: 4,
  insertSpaces: true,
  automaticLayout: true,
  wordWrap: 'off',
  scrollbar: {
    verticalScrollbarSize: 10,
    horizontalScrollbarSize: 10,
    verticalSliderSize: 8,
    horizontalSliderSize: 8,
    useShadows: false,
  },
  guides: {
    indentation: true,
    highlightActiveIndentation: true,
  },
  bracketPairColorization: {
    enabled: true,
    independentColorPoolPerBracketType: true,
  },
  renderWhitespace: 'selection',
  quickSuggestions: { other: true, comments: false, strings: false },
  suggestOnTriggerCharacters: true,
  fixedOverflowWidgets: true,
  stickyScroll: { enabled: false },
  overviewRulerBorder: false,
  hideCursorInOverviewRuler: true,
  mouseWheelZoom: false,
  contextmenu: true,
};

export const sourceEditorOptions: editor.IStandaloneEditorConstructionOptions = {
  ...sharedOptions,
};

export const outputEditorOptions: editor.IStandaloneEditorConstructionOptions = {
  ...sharedOptions,
  readOnly: true,
  domReadOnly: true,
  cursorStyle: 'line-thin',
  cursorBlinking: 'solid',
  renderLineHighlight: 'none',
  selectionHighlight: false,
  occurrencesHighlight: 'off',
  contextmenu: false,
  quickSuggestions: false,
  suggestOnTriggerCharacters: false,
};
