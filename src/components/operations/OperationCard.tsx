import { Check, type LucideIcon } from 'lucide-react';
import type { OperationDefinition, OperationId } from '../../types';

interface OperationCardProps {
  operation: OperationDefinition;
  icon: LucideIcon;
  selected: boolean;
  onSelect: (operationId: OperationId) => void;
}

export function OperationCard({ operation, icon: Icon, selected, onSelect }: OperationCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(operation.id)}
      aria-pressed={selected}
      className={[
        'group relative flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        selected
          ? 'border-accent/50 bg-gradient-to-br from-accent/[0.12] via-panel to-panel shadow-card'
          : 'border-line/80 bg-panel/70 hover:-translate-y-px hover:border-line hover:bg-elevated/50',
      ].join(' ')}
    >
      <span
        className={[
          'flex size-9 shrink-0 items-center justify-center rounded-lg border transition-colors duration-200',
          selected
            ? 'border-accent/30 bg-accent/15 text-accent-soft'
            : 'border-line/70 bg-elevated/70 text-muted group-hover:text-ink',
        ].join(' ')}
        aria-hidden="true"
      >
        <Icon className="size-[18px]" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span
            className={[
              'text-[10px] font-semibold uppercase tracking-[0.18em]',
              selected ? 'text-accent-soft' : 'text-muted',
            ].join(' ')}
          >
            {operation.name}
          </span>
          {selected ? (
            <Check className="ml-auto size-3.5 shrink-0 text-accent-soft" strokeWidth={2.25} aria-hidden="true" />
          ) : null}
        </span>
        <span className="mt-1 block text-sm font-semibold leading-snug text-ink">
          {operation.title}
        </span>
        <span className="mt-0.5 block text-xs leading-relaxed text-muted">
          {operation.description}
        </span>
      </span>
    </button>
  );
}
