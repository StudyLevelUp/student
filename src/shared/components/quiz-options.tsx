import { cn } from '@/ui/lib/utils';
import { Check } from 'lucide-react';

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export interface QuizOptionItem {
  id: string;
  optionText: string | null;
  imageUrl: string | null;
}

/**
 * The answer options of a quiz question as large radio cards with A-E
 * letters (S-QZ-03). Used by the student attempt and the tutor's
 * "Preview as student" (T-QZ-06), so both look the same.
 */
export function QuizOptions({
  name,
  options,
  selectedId,
  onSelect,
  disabled = false,
  label,
  optionLabel,
}: {
  /** Radio group name, unique per question. */
  name: string;
  options: readonly QuizOptionItem[];
  selectedId: string | null;
  onSelect: (optionId: string) => void;
  disabled?: boolean;
  /** Accessible name of the group, e.g. "Question 2 of 10". */
  label: string;
  /** Accessible name of an option without text, e.g. "Option B". */
  optionLabel: (letter: string) => string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-2.5">
      {options.map((option, position) => {
        const selected = selectedId === option.id;
        const letter = OPTION_LETTERS[position] ?? String(position + 1);
        return (
          <label
            key={option.id}
            className={cn(
              'flex min-h-14 cursor-pointer items-center gap-4 rounded-card border bg-surface py-2 pr-4 pl-2.5 transition-colors duration-150 ease-calm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2',
              selected
                ? 'border-primary bg-primary-soft shadow-[inset_0_0_0_1px_var(--color-primary)]'
                : 'border-border hover:border-border-strong hover:bg-surface-muted/60',
              disabled && 'cursor-default',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={selected}
              disabled={disabled}
              onChange={() => {
                onSelect(option.id);
              }}
              className="sr-only"
              aria-label={option.optionText ? undefined : optionLabel(letter)}
            />
            <span
              aria-hidden="true"
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-control border text-sm font-semibold',
                selected
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-border bg-surface text-text-muted',
              )}
            >
              {letter}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-2 py-1">
              {option.optionText ? (
                <span
                  className={cn(
                    'text-base break-words md:text-lg',
                    selected && 'font-medium text-primary-hover',
                  )}
                >
                  {option.optionText}
                </span>
              ) : null}
              {option.imageUrl ? (
                // Signed, short-lived URL: next/image can't optimise it.
                <img src={option.imageUrl} alt="" className="max-h-48 w-auto rounded-control" />
              ) : null}
            </span>
            {selected ? (
              <Check aria-hidden="true" className="size-5 shrink-0 text-primary" />
            ) : null}
          </label>
        );
      })}
    </div>
  );
}
