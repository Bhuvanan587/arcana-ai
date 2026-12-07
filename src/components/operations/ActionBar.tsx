import { ArrowRight, Info, Lock, Sparkles } from 'lucide-react';
import type { LanguageId, OperationId } from '../../types';
import { LanguageSelector } from '../ui/LanguageSelector';

interface ActionBarProps {
  operation: OperationId;
  sourceLanguageId: LanguageId;
  sourceLanguageLabel: string;
  targetLanguageId: LanguageId;
  onTargetLanguageChange: (languageId: LanguageId) => void;
  onGenerate: () => void;
}

export function ActionBar({
  operation,
  sourceLanguageId,
  sourceLanguageLabel,
  targetLanguageId,
  onTargetLanguageChange,
  onGenerate,
}: ActionBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-h-[38px] items-center">
        {operation === 'transmute' ? (
          <div className="flex animate-fade-in flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-lg border border-line/70 bg-panel/70 px-3 py-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
              Port to
            </span>
            <ArrowRight className="size-3.5 text-accent-soft/80" strokeWidth={2} aria-hidden="true" />
            <LanguageSelector
              id="target-language"
              ariaLabel="Target language"
              value={targetLanguageId}
              onChange={onTargetLanguageChange}
              disabledLanguageIds={[sourceLanguageId]}
            />
            <span className="hidden text-[11px] text-muted/70 lg:inline">
              from {sourceLanguageLabel}
            </span>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-[11px] leading-relaxed text-muted/80">
            <Info className="size-3.5 shrink-0 text-muted/70" strokeWidth={1.75} aria-hidden="true" />
            <span>
              Output stays in {sourceLanguageLabel}. AI processing arrives in a future
              development phase.
            </span>
          </p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden items-center gap-1.5 text-[11px] text-muted/70 lg:flex">
          <Lock className="size-3" strokeWidth={1.75} aria-hidden="true" />
          Interface preview — no AI connected
        </span>
        <button
          type="button"
          onClick={onGenerate}
          className="btn-primary w-full sm:w-auto"
          aria-label="Generate output"
        >
          <Sparkles className="size-4" strokeWidth={2} aria-hidden="true" />
          Generate
        </button>
      </div>
    </div>
  );
}
