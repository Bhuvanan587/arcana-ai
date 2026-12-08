import { useCallback, useState } from 'react';
import { getProvider } from '../data/providers';
import type { ByokSettings, ProviderId } from '../types';

export type ByokField = 'endpoint' | 'apiKey' | 'model';

export interface ByokSettingsController {
  settings: ByokSettings;
  selectProvider: (providerId: ProviderId) => void;
  updateField: (field: ByokField, value: string) => void;
  save: () => void;
  savedAt: number | null;
}

function createDefaultSettings(providerId: ProviderId): ByokSettings {
  const provider = getProvider(providerId);
  return {
    providerId,
    endpoint: provider.defaultEndpoint,
    apiKey: '',
    model: provider.defaultModel,
  };
}

/**
 * BYOK UI state.
 *
 * Intentionally memory-only: this hook never touches localStorage,
 * sessionStorage, cookies or the network. Refreshing the page discards
 * the configuration.
 */
export function useByokSettings(
  initialProviderId: ProviderId = 'deepseek',
): ByokSettingsController {
  const [settings, setSettings] = useState<ByokSettings>(() =>
    createDefaultSettings(initialProviderId),
  );
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const selectProvider = useCallback((providerId: ProviderId) => {
    const provider = getProvider(providerId);
    setSettings((current) => ({
      providerId,
      endpoint: provider.defaultEndpoint,
      // The key belongs to the user, not the preset — keep it in memory.
      apiKey: current.apiKey,
      model: provider.defaultModel,
    }));
    setSavedAt(null);
  }, []);

  const updateField = useCallback((field: ByokField, value: string) => {
    setSettings((current) => ({ ...current, [field]: value }));
    setSavedAt(null);
  }, []);

  const save = useCallback(() => {
    setSavedAt(Date.now());
  }, []);

  return { settings, selectProvider, updateField, save, savedAt };
}
