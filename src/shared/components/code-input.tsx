import { cn } from '@/ui/lib/utils';
import type { ComponentProps } from 'react';

const LENGTH = 6;

/**
 * The 6-digit code as six boxes. One real field lies over them, so pasting,
 * the phone's own code suggestion and screen readers work as usual.
 */
export function CodeInput({
  value,
  ...props
}: Omit<ComponentProps<'input'>, 'value'> & { value: string }) {
  const digits = Array.from(value.trim());
  return (
    <div className="group relative">
      <div aria-hidden="true" className="grid grid-cols-6 gap-2">
        {Array.from({ length: LENGTH }, (_, index) => (
          <span
            key={index}
            className={cn(
              'flex h-13 items-center justify-center rounded-control border bg-surface font-mono text-xl',
              props['aria-invalid'] ? 'border-danger' : 'border-border-strong',
              index === Math.min(digits.length, LENGTH - 1) &&
                'group-focus-within:border-text group-focus-within:ring-1 group-focus-within:ring-text',
            )}
          >
            {digits[index] ?? ''}
          </span>
        ))}
      </div>
      <input
        {...props}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={LENGTH}
        className="absolute inset-0 size-full cursor-text rounded-control bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
      />
    </div>
  );
}
