import { ChevronDown, Code2 } from 'lucide-react';
import { LANGUAGES } from '../../data/languages';
import type { LanguageId } from '../../types';

interface LanguageSelectorProps {
  id: string;
  ariaLabel: string;
  value: LanguageId;
  onChange: (languageId: LanguageId) => void;
  /** Languages rendered but not selectable (e.g. the current source language). */
  disabledLanguageIds?: readonly LanguageId[];
  className?: string;
}

export function LanguageSelector({
  id,
  ariaLabel,
  value,
  onChange,
  disabledLanguageIds = [],
  className = '',
}: LanguageSelectorProps) {
  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <Code2
        className="pointer-events-none absolute left-2.5 size-3.5 text-muted"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <select
        id={id}
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value as LanguageId)}
        className="field-select min-w-[7.25rem] cursor-pointer"
      >
        {LANGUAGES.map((language) => {
          const disabled = disabledLanguageIds.includes(language.id);
          return (
            <option key={language.id} value={language.id} disabled={disabled}>
              {language.label}
              {disabled ? ' · source' : ''}
            </option>
          );
        })}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2 size-3.5 text-muted"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </div>
  );
}
