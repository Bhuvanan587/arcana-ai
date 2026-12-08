import {
  DOCUMENTATION_LEVELS,
  describeDocumentationConfiguration,
  getDocumentationStylesForLanguage,
} from '../../data/documentation';
import { getLanguage } from '../../data/languages';
import type { IlluminateSettings, LanguageId } from '../../types';
import { ChoiceGroup } from '../ui/ChoiceGroup';

interface IlluminateSettingsPanelProps {
  languageId: LanguageId;
  settings: IlluminateSettings;
  onChange: (settings: IlluminateSettings) => void;
}

/** Documentation style + depth configuration for Illuminate. */
export function IlluminateSettingsPanel({
  languageId,
  settings,
  onChange,
}: IlluminateSettingsPanelProps) {
  const language = getLanguage(languageId);
  const styles = getDocumentationStylesForLanguage(languageId);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <ChoiceGroup
          legend="Documentation style"
          hint={`Conventions available for ${language.label}.`}
          name="documentation-style"
          options={styles}
          value={settings.style}
          onChange={(style) => onChange({ ...settings, style })}
          columns={2}
        />
        <ChoiceGroup
          legend="Documentation level"
          name="documentation-level"
          options={DOCUMENTATION_LEVELS}
          value={settings.level}
          onChange={(level) => onChange({ ...settings, level })}
          columns={1}
        />
      </div>
      <p
        className="rounded-lg border border-line/60 bg-elevated/30 px-3 py-2 text-[11px] leading-relaxed text-muted"
        aria-live="polite"
      >
        <span className="font-semibold uppercase tracking-[0.14em] text-muted/70">
          Configuration ·{' '}
        </span>
        {describeDocumentationConfiguration(settings.style, settings.level)}
      </p>
    </div>
  );
}
