import { Sparkles } from 'lucide-react';
import { OPERATIONS } from '../../data/operations';
import type { OperationId } from '../../types';
import { OperationCard } from './OperationCard';
import { OPERATION_ICONS } from './operationIcons';

interface OperationSelectorProps {
  value: OperationId;
  onChange: (operationId: OperationId) => void;
}

export function OperationSelector({ value, onChange }: OperationSelectorProps) {
  return (
    <section aria-labelledby="operation-heading" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="operation-heading"
            className="text-[13px] font-semibold tracking-wide text-ink"
          >
            Operation
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Choose how ARCANA should transform your source code.
          </p>
        </div>
        <span
          className="pill hidden sm:inline-flex"
          title="Operation settings are validated locally in this build"
        >
          <Sparkles className="size-3 text-accent-soft/80" strokeWidth={1.75} aria-hidden="true" />
          Preview build
        </span>
      </div>
      <div
        role="group"
        aria-label="Operation selection"
        className="grid grid-cols-1 gap-3 md:grid-cols-3"
      >
        {OPERATIONS.map((operation) => (
          <OperationCard
            key={operation.id}
            operation={operation}
            icon={OPERATION_ICONS[operation.id]}
            selected={operation.id === value}
            onSelect={onChange}
          />
        ))}
      </div>
    </section>
  );
}

