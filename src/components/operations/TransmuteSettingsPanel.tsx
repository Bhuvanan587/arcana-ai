import { ArrowRight, Braces, Repeat2 } from 'lucide-react';
import { getLanguage } from '../../data/languages';
import type { LanguageId } from '../../types';
import { LanguageSelector } from '../ui/LanguageSelector';

interface TransmuteSettingsPanelProps {
  sourceLanguageId: LanguageId;
  targetLanguageId: LanguageId;
  onTargetLanguageChange: (languageId: LanguageId) => void;
}

/** Source/target language configuration for Transmute. */
export function TransmuteSettingsPanel({
  sourceLanguageId,
  targetLanguageId,
  onTargetLanguageChange,
}: TransmuteSettingsPanelProps) {
  const source = getLanguage(sourceLanguageId);
  const target = getLanguage(targetLanguageId);
  const languagesMatch = sourceLanguageId === targetLanguageId;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-line/70 bg-elevated/30 p-3">
          <p className="field-label">Source language</p>
          <p className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-ink">
            <Braces className="size-3.5 text-muted" strokeWidth={1.75} aria-hidden="true" />
            {source.label}
            <span className="font-mono text-[10px] font-normal text-muted">
              .{source.extension}
            </span>
          </p>
        </div>
        <div className="rounded-lg border border-accent/30 bg-accent/[0.06] p-3">
          <label htmlFor="target-language" className="field-label">
            Target language
          </label>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <LanguageSelector
              id="target-language"
              ariaLabel="Target language"
              value={targetLanguageId}
              onChange={onTargetLanguageChange}
              disabledLanguageIds={[sourceLanguageId]}
            />
            <span className="font-mono text-[10px] text-muted">.{target.extension}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line/60 bg-elevated/30 px-3 py-2">
        <Repeat2 className="size-3.5 text-accent-soft/80" strokeWidth={1.75} aria-hidden="true" />
        <span className="text-[11px] font-semibold text-ink">{source.label}</span>
        <ArrowRight className="size-3 text-muted" strokeWidth={2} aria-hidden="true" />
        <span className="text-[11px] font-semibold text-accent-soft">{target.label}</span>
        <span className="text-[11px] text-muted">
          · {source.label} → {target.label} conversion preview. Behaviour-preserving port will be
          enabled with the AI integration phase.
        </span>
      </div>

      {languagesMatch ? (
        <p role="alert" className="text-[11px] font-medium text-amber-300">
          Target language must differ from the source language.
        </p>
      ) : null}
    </div>
  );
}
