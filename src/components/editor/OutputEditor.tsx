import Editor from '@monaco-editor/react';
import { Braces, Check, Copy, Download, GitCompare, Orbit, Sparkles } from 'lucide-react';
import { useClipboard } from '../../hooks/useClipboard';
import { ARCANA_MONACO_THEME, defineArcanaTheme } from '../../services/monacoTheme';
import type { Notify } from '../../types';
import { EditorLoading } from './EditorLoading';
import { outputEditorOptions } from './editorOptions';

interface OutputEditorProps {
  value: string;
  monacoLanguage: string;
  languageLabel: string;
  /** Target file name, e.g. "calculator.test.ts". */
  fileName: string;
  emptyHint: string;
  notify: Notify;
  onDownload: () => void;
}

function OutputEmptyState({ emptyHint }: { emptyHint: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="relative">
        <div
          className="absolute inset-0 rounded-2xl bg-accent/15 blur-xl"
          aria-hidden="true"
        />
        <div className="relative flex size-12 items-center justify-center rounded-2xl border border-line/80 bg-elevated/60">
          <Orbit className="size-5 text-accent-soft" strokeWidth={1.5} aria-hidden="true" />
        </div>
      </div>
      <div className="max-w-[300px] space-y-1.5">
        <p className="text-sm font-semibold text-ink">Nothing generated yet</p>
        <p className="text-xs leading-relaxed text-muted">
          {emptyHint} Choose an operation, then run Generate.
        </p>
      </div>
      <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-muted/60">
        <Sparkles className="size-3" strokeWidth={1.75} aria-hidden="true" />
        Where code changes form
      </p>
    </div>
  );
}

export function OutputEditor({
  value,
  monacoLanguage,
  languageLabel,
  fileName,
  emptyHint,
  notify,
  onDownload,
}: OutputEditorProps) {
  const { copied, copy } = useClipboard();
  const hasOutput = value.trim().length > 0;

  const handleCopy = async () => {
    if (!hasOutput) {
      return;
    }

    const succeeded = await copy(value);
    notify(
      succeeded
        ? {
            variant: 'success',
            title: 'Output copied',
            message: 'Generated code is now on your clipboard.',
          }
        : {
            variant: 'error',
            title: 'Copy failed',
            message: 'Your browser blocked clipboard access for this page.',
          },
    );
  };

  return (
    <section className="panel" aria-labelledby="output-heading">
      <header className="panel-header">
        <div className="flex min-w-0 items-center gap-2">
          <h2
            id="output-heading"
            className="text-[13px] font-semibold tracking-wide text-ink"
          >
            Generated Output
          </h2>
          <span className="pill hidden sm:inline-flex" title="Output language">
            <Braces className="size-3" strokeWidth={1.75} aria-hidden="true" />
            {languageLabel}
          </span>
          <span
            className="hidden items-center gap-1.5 rounded-md border border-line/60 bg-elevated/40 px-1.5 py-0.5 font-mono text-[10px] text-muted md:inline-flex"
            title="Target file name"
          >
            {fileName}
          </span>
        </div>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <span className="hidden h-4 w-px bg-line/70 sm:block" aria-hidden="true" />
          <button
            type="button"
            className="btn-ghost"
            disabled
            title="Compare view — available in a future update"
            aria-label="Compare source and output (coming soon)"
          >
            <GitCompare className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden md:inline">Compare</span>
            <span className="hidden rounded border border-line/70 bg-elevated/60 px-1 py-px text-[9px] uppercase tracking-wider text-muted/70 sm:inline">
              Soon
            </span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="icon-btn"
            disabled={!hasOutput}
            aria-label="Copy output to clipboard"
            title={hasOutput ? 'Copy output' : 'No output to copy yet'}
          >
            {copied ? (
              <Check className="size-4 text-success" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Copy className="size-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="icon-btn"
            disabled={!hasOutput}
            aria-label="Download output"
            title={hasOutput ? 'Download output' : 'No output to download yet'}
          >
            <Download className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </header>
      <div className="editor-frame relative">
        {hasOutput ? (
          <Editor
            height="100%"
            language={monacoLanguage}
            path={`output/${fileName}`}
            value={value}
            theme={ARCANA_MONACO_THEME}
            beforeMount={defineArcanaTheme}
            options={outputEditorOptions}
            loading={<EditorLoading />}
            aria-label="Generated output editor (read only)"
          />
        ) : (
          <OutputEmptyState emptyHint={emptyHint} />
        )}
      </div>
    </section>
  );
}
