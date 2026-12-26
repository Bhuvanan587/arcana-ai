import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Info,
} from 'lucide-react';
import { getOperation } from '../../data/operations';
import { describeGenerationRequest } from '../../services/generation';
import type {
  GenerationRequest,
  GenerationResult,
  GenerationStatus,
  GenerationValidation,
  OperationId,
} from '../../types';

interface ActionBarProps {
  operation: OperationId;
  sourceLanguageLabel: string;
  validation: GenerationValidation;
  status: GenerationStatus;
  canGenerate: boolean;
  isGenerating: boolean;
  lastRequest: GenerationRequest | null;
  result?: GenerationResult | null;
  error?: string | null;
  onGenerate: () => void;
}

/**
 * Shared generation controller UI. Reports validation issues, live loading
 * state, the real result (explanation + warnings) and mapped errors — never
 * fabricated output.
 */
export function ActionBar({
  operation,
  sourceLanguageLabel,
  validation,
  status,
  canGenerate,
  isGenerating,
  lastRequest,
  result = null,
  error = null,
  onGenerate,
}: ActionBarProps) {
  const definition = getOperation(operation);
  const summary = lastRequest ? describeGenerationRequest(lastRequest) : [];

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line/70 bg-panel/60 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1.5" aria-live="polite">
        {validation.issues.length > 0 ? (
          <ul className="space-y-1">
            {validation.issues.map((issue) => (
              <li
                key={`${issue.field}-${issue.message}`}
                className="flex items-start gap-2 text-[11px] leading-relaxed text-amber-300"
              >
                <AlertCircle className="mt-px size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{issue.message}</span>
              </li>
            ))}
          </ul>
        ) : status === 'preparing' ? (
          <p className="flex items-center gap-2 text-[11px] text-muted">
            <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" />
            Generating {definition.name} output…
          </p>
        ) : status === 'failed' ? (
          <div className="space-y-1">
            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-red-300">
              <AlertCircle className="mt-px size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{error ?? `${definition.name} could not be completed.`}</span>
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {summary.map((item) => (
                <li
                  key={item.label}
                  className="inline-flex items-center gap-1.5 rounded border border-line/60 bg-elevated/40 px-1.5 py-0.5 text-[10px]"
                >
                  <span className="uppercase tracking-[0.12em] text-muted/70">{item.label}</span>
                  <span className="font-medium text-ink/90">{item.value}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : status === 'succeeded' && result ? (
          <div className="space-y-1.5">
            <p className="flex items-center gap-2 text-[11px] font-medium text-success">
              <CheckCircle2 className="size-3.5" strokeWidth={2} aria-hidden="true" />
              {result.explanation ?? `${definition.name} complete.`}
            </p>
            {result.warnings.length > 0 ? (
              <ul className="space-y-1">
                {result.warnings.map((warning) => (
                  <li
                    key={warning}
                    className="flex items-start gap-2 text-[11px] leading-relaxed text-amber-300"
                  >
                    <AlertTriangle className="mt-px size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>{warning}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <ul className="flex flex-wrap gap-1.5">
              {summary.map((item) => (
                <li
                  key={item.label}
                  className="inline-flex items-center gap-1.5 rounded border border-line/60 bg-elevated/40 px-1.5 py-0.5 text-[10px]"
                >
                  <span className="uppercase tracking-[0.12em] text-muted/70">{item.label}</span>
                  <span className="font-medium text-ink/90">{item.value}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-[11px] leading-relaxed text-muted">
            <Info className="size-3.5 shrink-0 text-muted/70" strokeWidth={1.75} aria-hidden="true" />
            <span>
              {definition.title} · {sourceLanguageLabel} source. Configure a provider on the
              backend, then run Generate.
            </span>
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <kbd className="kbd hidden sm:inline-flex" title="Keyboard shortcut">
          ⌘/Ctrl + ↵
        </kbd>
        <button
          type="button"
          onClick={onGenerate}
          className="btn-primary w-full sm:w-auto"
          aria-label={`Generate ${definition.name} output`}
          aria-busy={isGenerating}
          disabled={!canGenerate}
        >
          {isGenerating ? (
            <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Sparkles className="size-4" strokeWidth={2} aria-hidden="true" />
          )}
          {isGenerating ? 'Generating…' : 'Generate'}
        </button>
      </div>
    </div>
  );
}

