import { getOperation } from '../../data/operations';
import type {
  IlluminateSettings,
  LanguageId,
  OperationId,
  ProveSettings,
} from '../../types';
import { IlluminateSettingsPanel } from './IlluminateSettingsPanel';
import { OPERATION_ICONS } from './operationIcons';
import { ProveSettingsPanel } from './ProveSettingsPanel';
import { TransmuteSettingsPanel } from './TransmuteSettingsPanel';

interface OperationSettingsProps {
  operation: OperationId;
  sourceLanguageId: LanguageId;
  illuminateSettings: IlluminateSettings;
  onIlluminateSettingsChange: (settings: IlluminateSettings) => void;
  proveSettings: ProveSettings;
  onProveSettingsChange: (settings: ProveSettings) => void;
  targetLanguageId: LanguageId;
  onTargetLanguageChange: (languageId: LanguageId) => void;
}

/**
 * Operation-specific configuration surface. Only the panel for the active
 * operation is mounted, so Transmute's target selector disappears for
 * Illuminate and Prove.
 */
export function OperationSettings({
  operation,
  sourceLanguageId,
  illuminateSettings,
  onIlluminateSettingsChange,
  proveSettings,
  onProveSettingsChange,
  targetLanguageId,
  onTargetLanguageChange,
}: OperationSettingsProps) {
  const definition = getOperation(operation);
  const Icon = OPERATION_ICONS[operation];

  return (
    <section className="panel" aria-labelledby="configuration-heading">
      <header className="panel-header">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-md border border-accent/25 bg-accent/10 text-accent-soft"
            aria-hidden="true"
          >
            <Icon className="size-3.5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <h2
              id="configuration-heading"
              className="text-[13px] font-semibold tracking-wide text-ink"
            >
              Configuration
            </h2>
            <p className="text-[11px] text-muted">
              {definition.name} · {definition.title}
            </p>
          </div>
        </div>
        <span className="pill ml-auto hidden sm:inline-flex" title="Settings are validated locally">
          Local validation
        </span>
      </header>
      <div className="p-3.5 sm:p-4">
        {operation === 'illuminate' ? (
          <IlluminateSettingsPanel
            languageId={sourceLanguageId}
            settings={illuminateSettings}
            onChange={onIlluminateSettingsChange}
          />
        ) : null}
        {operation === 'prove' ? (
          <ProveSettingsPanel
            languageId={sourceLanguageId}
            settings={proveSettings}
            onChange={onProveSettingsChange}
          />
        ) : null}
        {operation === 'transmute' ? (
          <TransmuteSettingsPanel
            sourceLanguageId={sourceLanguageId}
            targetLanguageId={targetLanguageId}
            onTargetLanguageChange={onTargetLanguageChange}
          />
        ) : null}
      </div>
    </section>
  );
}
