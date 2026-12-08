import { Check } from 'lucide-react';
import type { ChoiceOption } from './ChoiceGroup';

interface ChipChecklistProps<T extends string> {
  legend: string;
  hint?: string;
  options: readonly ChoiceOption<T>[];
  values: readonly T[];
  onToggle: (value: T) => void;
  /** Inline validation message (e.g. nothing selected). */
  error?: string;
}

/** Multi-select checklist rendered as checkbox chips. */
export function ChipChecklist<T extends string>({
  legend,
  hint,
  options,
  values,
  onToggle,
  error,
}: ChipChecklistProps<T>) {
  return (
    <fieldset className="min-w-0">
      <legend className="field-label">{legend}</legend>
      {hint ? <p className="mt-1 text-[11px] leading-relaxed text-muted/80">{hint}</p> : null}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = values.includes(option.id);
          return (
            <label
              key={option.id}
              title={option.description}
              className={[
                'group inline-flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150',
                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/60 has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-canvas',
                checked
                  ? 'border-accent/50 bg-accent/[0.12] text-ink'
                  : 'border-line/70 bg-elevated/30 text-muted hover:border-line hover:bg-elevated/60 hover:text-ink',
              ].join(' ')}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(option.id)}
                aria-label={option.label}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={[
                  'flex size-3.5 items-center justify-center rounded border transition-colors',
                  checked
                    ? 'border-accent bg-accent text-white'
                    : 'border-line bg-panel text-transparent',
                ].join(' ')}
              >
                <Check className="size-2.5" strokeWidth={3} />
              </span>
              {option.label}
            </label>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-[11px] font-medium text-amber-300">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
