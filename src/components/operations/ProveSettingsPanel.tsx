import { getLanguage } from '../../data/languages';
import {
  getTestFrameworksForLanguage,
  TEST_PREFERENCES,
} from '../../data/testFrameworks';
import type { LanguageId, ProveSettings, TestPreferenceId } from '../../types';
import { ChipChecklist } from '../ui/ChipChecklist';
import { ChoiceGroup } from '../ui/ChoiceGroup';

interface ProveSettingsPanelProps {
  languageId: LanguageId;
  settings: ProveSettings;
  onChange: (settings: ProveSettings) => void;
}

/** Framework + coverage preferences for Prove. */
export function ProveSettingsPanel({
  languageId,
  settings,
  onChange,
}: ProveSettingsPanelProps) {
  const language = getLanguage(languageId);
  const frameworks = getTestFrameworksForLanguage(languageId);

  const togglePreference = (preferenceId: TestPreferenceId) => {
    const selected = settings.preferences.includes(preferenceId);
    const preferences = selected
      ? settings.preferences.filter((id) => id !== preferenceId)
      : [...settings.preferences, preferenceId];
    onChange({ ...settings, preferences });
  };

  return (
    <div className="space-y-4">
      <ChoiceGroup
        legend="Testing framework"
        hint={`Frameworks relevant to ${language.label}.`}
        name="test-framework"
        options={frameworks}
        value={settings.frameworkId}
        onChange={(frameworkId) => onChange({ ...settings, frameworkId })}
        columns={2}
      />
      <ChipChecklist
        legend="Test preferences"
        hint="Combine as many coverage goals as you need."
        options={TEST_PREFERENCES}
        values={settings.preferences}
        onToggle={togglePreference}
        error={
          settings.preferences.length === 0 ? 'Select at least one test preference.' : undefined
        }
      />
    </div>
  );
}
