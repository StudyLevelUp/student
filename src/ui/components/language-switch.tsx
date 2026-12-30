'use client';

import { cn } from '../lib/utils';

export interface LanguageOption {
  value: string;
  /** Name of the language in that language ("සිංහල", "English"). */
  label: string;
}

/**
 * Two-way language toggle (Sinhala / English). Presentational: the app wires
 * `onChange` to its router (next-intl) and to the saved profile preference.
 */
export function LanguageSwitch({
  options,
  value,
  onChange,
  label,
  className,
  disabled,
}: {
  options: readonly LanguageOption[];
  value: string;
  onChange: (value: string) => void;
  /** Accessible name of the group, in the current language. */
  label: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex overflow-hidden rounded-control border border-border-strong bg-surface',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            lang={option.value}
            aria-pressed={active}
            disabled={disabled}
            onClick={() => {
              if (!active) onChange(option.value);
            }}
            className={cn(
              'min-h-[2.625rem] flex-1 px-3.5 text-sm font-medium transition-colors duration-150 focus-visible:-outline-offset-2',
              active
                ? 'bg-primary text-on-primary focus-visible:outline-on-primary'
                : 'hover:bg-surface-muted',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
