import { Check } from 'lucide-react';

export interface ChoiceOption<T extends string> {
  readonly id: T;
  readonly label: string;
  readonly description?: string;
}

interface ChoiceGroupProps<T extends string> {
  /** Visible fieldset legend. */
  legend: string;
  /** Optional supporting text rendered under the legend. */
  hint?: string;
  /** Shared radio group name. */
  name: string;
  options: readonly ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  columns?: 1 | 2 | 3;
}

const COLUMN_CLASSES: Record<1 | 2 | 3, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
};

/** Accessible single-select option cards (native radios, styled labels). */
export function ChoiceGroup<T extends string>({
  legend,
  hint,
  name,
  options,
  value,
  onChange,
  columns = 2,
}: ChoiceGroupProps<T>) {
  return (
    <fieldset className="min-w-0">
      <legend className="field-label">{legend}</legend>
      {hint ? <p className="mt-1 text-[11px] leading-relaxed text-muted/80">{hint}</p> : null}
      <div className={`mt-2 grid gap-2 ${COLUMN_CLASSES[columns]}`}>
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <label
              key={option.id}
              className={[
                'group relative flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition-colors duration-150',
                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/60 has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-canvas',
                selected
                  ? 'border-accent/50 bg-accent/[0.08]'
                  : 'border-line/70 bg-elevated/30 hover:border-line hover:bg-elevated/60',
              ].join(' ')}
            >
              <input
                type="radio"
                name={name}
                value={option.id}
                checked={selected}
                onChange={() => onChange(option.id)}
                aria-label={option.label}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={[
                  'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors',
                  selected
                    ? 'border-accent bg-accent text-white'
                    : 'border-line bg-panel text-transparent group-hover:border-muted/60',
                ].join(' ')}
              >
                <Check className="size-2.5" strokeWidth={3} />
              </span>
              <span className="min-w-0">
                <span
                  className={[
                    'block text-xs font-semibold',
                    selected ? 'text-ink' : 'text-ink/85',
                  ].join(' ')}
                >
                  {option.label}
                </span>
                {option.description ? (
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                    {option.description}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
