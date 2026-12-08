import Editor, { type OnMount } from '@monaco-editor/react';
import { Eraser, FileCode2, FilePlus2, Sparkles } from 'lucide-react';
import { useRef } from 'react';
import { getLanguage, isPristineSample } from '../../data/languages';
import { ARCANA_MONACO_THEME, defineArcanaTheme } from '../../services/monacoTheme';
import type { LanguageId } from '../../types';
import { LanguageSelector } from '../ui/LanguageSelector';
import { EditorLoading } from './EditorLoading';
import { sourceEditorOptions } from './editorOptions';

interface SourceEditorProps {
  code: string;
  languageId: LanguageId;
  onCodeChange: (code: string) => void;
  onLanguageChange: (languageId: LanguageId) => void;
  onClear: () => void;
  onInsertSample: () => void;
  /** Cmd/Ctrl + Enter inside the editor triggers the shared generation flow. */
  onGenerate: () => void;
}

interface SourceEmptyStateProps {
  languageLabel: string;
  onInsertSample: () => void;
}

function SourceEmptyState({ languageLabel, onInsertSample }: SourceEmptyStateProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="flex size-10 items-center justify-center rounded-xl border border-line/70 bg-elevated/50 text-muted">
        <FileCode2 className="size-[18px]" strokeWidth={1.5} aria-hidden="true" />
      </div>
      <div className="max-w-[280px] space-y-1">
        <p className="text-sm font-medium text-ink/90">Your canvas is empty</p>
        <p className="text-xs leading-relaxed text-muted">
          Paste your code, or start from the {languageLabel} sample.
        </p>
      </div>
      <button type="button" onClick={onInsertSample} className="btn-ghost pointer-events-auto">
        <Sparkles className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
        Insert {languageLabel} sample
      </button>
    </div>
  );
}

export function SourceEditor({
  code,
  languageId,
  onCodeChange,
  onLanguageChange,
  onClear,
  onInsertSample,
  onGenerate,
}: SourceEditorProps) {
  const language = getLanguage(languageId);
  const isEmpty = code.trim() === '';
  const isModified = !isEmpty && !isPristineSample(code, languageId);

  // Monaco commands capture their callback on mount, so route through a ref to
  // always invoke the latest generation handler (and latest source state).
  const onGenerateRef = useRef(onGenerate);
  onGenerateRef.current = onGenerate;

  const handleMount: OnMount = (editor, monaco) => {
    // Override Monaco's default Ctrl/Cmd+Enter (insert line below) so the
    // editor shortcut matches the Generate action everywhere in the workspace.
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      onGenerateRef.current();
    });
  };

  return (
    <section className="panel" aria-labelledby="source-heading">
      <header className="panel-header">
        <div className="flex min-w-0 items-center gap-2">
          <h2
            id="source-heading"
            className="text-[13px] font-semibold tracking-wide text-ink"
          >
            Source Code
          </h2>
          <span
            className="hidden items-center gap-1.5 rounded-md border border-line/60 bg-elevated/40 px-1.5 py-0.5 font-mono text-[10px] text-muted sm:inline-flex"
            title="Current file"
          >
            <FileCode2 className="size-3" strokeWidth={1.75} aria-hidden="true" />
            {language.fileName}
          </span>
          {isModified ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/25 bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300"
              title="Source differs from the starter sample and is not saved anywhere"
            >
              <span className="size-1.5 rounded-full bg-amber-300" aria-hidden="true" />
              Edited
            </span>
          ) : null}
        </div>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <LanguageSelector
            id="source-language"
            ariaLabel="Source language"
            value={languageId}
            onChange={onLanguageChange}
          />
          <span className="hidden h-4 w-px bg-line/70 sm:block" aria-hidden="true" />
          <button
            type="button"
            onClick={onInsertSample}
            className="btn-ghost"
            title={`Insert ${language.label} sample`}
          >
            <FilePlus2 className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">Sample</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            className="btn-ghost"
            title="Clear source code"
            disabled={isEmpty}
          >
            <Eraser className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </header>
      <div className="editor-frame relative">
        <Editor
          height="100%"
          language={language.monacoLanguage}
          path={`source.${language.extension}`}
          value={code}
          onChange={(value) => onCodeChange(value ?? '')}
          onMount={handleMount}
          theme={ARCANA_MONACO_THEME}
          beforeMount={defineArcanaTheme}
          options={sourceEditorOptions}
          loading={<EditorLoading />}
          aria-label="Source code editor"
        />
        {isEmpty ? (
          <SourceEmptyState
            languageLabel={language.label}
            onInsertSample={onInsertSample}
          />
        ) : null}
      </div>
    </section>
  );
}
