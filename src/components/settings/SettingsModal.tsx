import { useState } from 'react';
import {
  ChevronDown,
  Cloud,
  Eye,
  EyeOff,
  KeyRound,
  Settings2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PROVIDERS, getProvider } from '../../data/providers';
import type { ByokSettingsController } from '../../hooks/useByokSettings';
import type { Notify, ProviderId } from '../../types';
import { Modal } from '../ui/Modal';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  controller: ByokSettingsController;
  notify: Notify;
}

interface SettingsNotice {
  readonly tone: 'info' | 'warning';
  readonly message: string;
}

const NOTICE_CLASSES: Record<SettingsNotice['tone'], string> = {
  info: 'border-accent/30 bg-accent/[0.08] text-muted',
  warning: 'border-amber-400/30 bg-amber-400/[0.08] text-amber-200',
};

/**
 * BYOK interface preview. Everything here is local: the API key is masked,
 * held in component memory and never written to storage or sent anywhere.
 */
export function SettingsModal({ open, onClose, controller, notify }: SettingsModalProps) {
  const { settings, selectProvider, updateField, save } = controller;
  const [showKey, setShowKey] = useState(false);
  const [notice, setNotice] = useState<SettingsNotice | null>(null);

  const provider = getProvider(settings.providerId);
  const canTestConnection =
    settings.endpoint.trim() !== '' &&
    settings.apiKey.trim() !== '' &&
    settings.model.trim() !== '';

  const handleClose = () => {
    setShowKey(false);
    setNotice(null);
    onClose();
  };

  const handleProviderChange = (providerId: ProviderId) => {
    selectProvider(providerId);
    setNotice(null);
  };

  const handleTestConnection = () => {
    if (!canTestConnection) {
      return;
    }

    setNotice({
      tone: 'warning',
      message:
        'Connection testing is not available yet. The AI integration phase will add provider handshakes — no request was sent.',
    });
    notify({
      variant: 'info',
      title: 'Connection test unavailable',
      message: 'Provider connections are not wired yet. Nothing was transmitted.',
    });
  };

  const handleSave = () => {
    save();
    setNotice({
      tone: 'info',
      message:
        'Configuration held in memory for this session only. Nothing was stored and nothing was transmitted.',
    });
    notify({
      variant: 'success',
      title: 'Configuration saved for this session',
      message: 'Credentials remain in memory only — they are never persisted or transmitted.',
    });
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      labelledBy="settings-title"
      describedBy="settings-description"
      size="lg"
    >
      <header className="flex items-start justify-between gap-3 border-b border-line/70 p-4">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-accent/25 bg-accent/10 text-accent-soft">
            <Settings2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="settings-title" className="text-sm font-semibold text-ink">
              Provider Settings
            </h2>
            <p id="settings-description" className="mt-0.5 text-[11px] leading-relaxed text-muted">
              Bring your own key — interface preview only. Provider connections are not wired yet.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="icon-btn -mr-1 -mt-1"
          aria-label="Close settings"
        >
          <X className="size-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </header>

      <div className="overflow-y-auto p-4">
        <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-line/70 bg-elevated/30 px-3 py-2">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-accent-soft/80"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <p className="text-[11px] leading-relaxed text-muted">
            <span className="font-semibold text-ink/90">Server-side credentials.</span> ARCANA
            Generation uses a provider configured on the backend. This form stays in memory for
            this session only — nothing is written to localStorage or transmitted anywhere.
          </p>
        </div>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            handleSave();
          }}
        >
          <div>
            <label htmlFor="settings-provider" className="field-label">
              Provider
            </label>
            <div className="relative mt-1.5 inline-flex w-full items-center">
              <Cloud
                className="pointer-events-none absolute left-2.5 size-3.5 text-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <select
                id="settings-provider"
                value={settings.providerId}
                onChange={(event) => handleProviderChange(event.target.value as ProviderId)}
                className="field-select cursor-pointer"
                aria-describedby="settings-provider-description"
              >
                {PROVIDERS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 size-3.5 text-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            <p
              id="settings-provider-description"
              className="mt-1 text-[11px] leading-relaxed text-muted"
            >
              {provider.description}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="settings-endpoint" className="field-label">
                API endpoint
              </label>
              <input
                id="settings-endpoint"
                type="text"
                value={settings.endpoint}
                onChange={(event) => updateField('endpoint', event.target.value)}
                placeholder="https://api.example.com/v1"
                className="field-input mt-1.5 font-mono"
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="none"
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="settings-model" className="field-label">
                Model ID
              </label>
              <input
                id="settings-model"
                type="text"
                value={settings.model}
                onChange={(event) => updateField('model', event.target.value)}
                placeholder="provider-model-id"
                className="field-input mt-1.5 font-mono"
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="none"
              />
            </div>
          </div>


          <div>
            <label htmlFor="settings-api-key" className="field-label">
              API key
            </label>
            <div className="relative mt-1.5">
              <KeyRound
                className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="settings-api-key"
                type={showKey ? 'text' : 'password'}
                value={settings.apiKey}
                onChange={(event) => updateField('apiKey', event.target.value)}
                placeholder={provider.keyPlaceholder}
                className="field-input pl-8 pr-10 font-mono"
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="none"
                aria-describedby="settings-security-note"
              />
              <button
                type="button"
                onClick={() => setShowKey((current) => !current)}
                className="absolute right-1 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-panel hover:text-ink"
                aria-pressed={showKey}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                title={showKey ? 'Hide API key' : 'Show API key'}
              >
                {showKey ? (
                  <EyeOff className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
            <p id="settings-security-note" className="mt-1 text-[11px] leading-relaxed text-muted">
              Masked by default. This value never leaves the page and is discarded on refresh.
            </p>
          </div>

          {notice ? (
            <p
              role="status"
              className={`rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${NOTICE_CLASSES[notice.tone]}`}
            >
              {notice.message}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 border-t border-line/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-muted/80">
              Test Connection and Save are interface placeholders.
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={handleTestConnection}
                className="btn-ghost justify-center px-3 py-2 text-sm"
                disabled={!canTestConnection}
                title={
                  canTestConnection
                    ? 'Test Connection (not available yet)'
                    : 'Enter an endpoint, model and key first'
                }
              >
                Test Connection
              </button>
              <button type="submit" className="btn-primary">
                Save Configuration
              </button>
            </div>
          </div>
        </form>
      </div>
    </Modal>
  );
}

