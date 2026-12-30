import { cn } from '@/ui/lib/utils';
import { Check } from 'lucide-react';

/** Live hint under a new-password field: which parts of the rule are met. */
export function PasswordChecklist({
  value,
  labels,
}: {
  value: string;
  labels: { length: string; letter: string; number: string };
}) {
  const rules = [
    { key: 'length', met: value.length >= 8, label: labels.length },
    { key: 'letter', met: /\p{L}/u.test(value), label: labels.letter },
    { key: 'number', met: /\d/.test(value), label: labels.number },
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-live="polite">
      {rules.map((rule) => (
        <li
          key={rule.key}
          className={cn(
            'inline-flex items-center gap-1.5',
            rule.met ? 'text-text' : 'text-text-muted',
          )}
        >
          {rule.met ? (
            <span
              aria-hidden="true"
              className="inline-flex size-4 items-center justify-center rounded-full bg-primary text-on-primary"
            >
              <Check className="size-2.5" strokeWidth={3.5} />
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="size-4 rounded-full border-[1.5px] border-text-muted/60"
            />
          )}
          {rule.label}
        </li>
      ))}
    </ul>
  );
}
