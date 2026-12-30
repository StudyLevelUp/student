import { cn } from '@/ui/lib/utils';

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export interface QuizOptionItem {
  id: string;
  optionText: string | null;
  imageUrl: string | null;
}

/**
 * The answer options of a quiz question as large radio boxes with A-E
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
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-2">
      {options.map((option, position) => {
        const selected = selectedId === option.id;
        const letter = OPTION_LETTERS[position] ?? String(position + 1);
        return (
          <label
            key={option.id}
            className={cn(
              'flex min-h-14 cursor-pointer items-center gap-5 rounded-control border px-4.5 py-2.5 transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-text',
              selected
                ? 'border-text bg-highlight'
                : 'border-border-strong bg-surface hover:bg-surface-muted',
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
            <span aria-hidden="true" className="w-3.5 shrink-0 font-mono">
              {letter}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-2 py-1">
              {option.optionText ? <span className="break-words">{option.optionText}</span> : null}
              {option.imageUrl ? (
                // Signed, short-lived URL: next/image can't optimise it.
                <img src={option.imageUrl} alt="" className="max-h-48 w-auto rounded-control" />
              ) : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}
