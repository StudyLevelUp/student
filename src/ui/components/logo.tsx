import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';

const WING =
  'M38 33C40 20 48 9 59 4c1 0 1.6.6 1.3 1.6C59 10 56 14 52.5 16.5 55.5 16 58 16.3 59.6 17c.9.4.8 1.6 0 2C57 21 54 23 50.6 24.5c2.2.2 4 .9 5.3 2 .7.6.4 1.7-.5 1.9C50 30 44 32.5 38 33Z';

/**
 * The Uniwings mark: a U taking flight, with the sun inside. Keep it in step
 * with each app's `src/app/icon.svg`; the product name comes from @/config/brand.
 */
export function LogoMark({
  className,
  tone = 'default',
  ...props
}: ComponentProps<'svg'> & { tone?: 'default' | 'inverted' }) {
  const ink = tone === 'inverted' ? '#FFFFFF' : '#1C3AA9';
  return (
    <svg
      viewBox="9 0 54 54"
      aria-hidden="true"
      className={cn('size-9 shrink-0', className)}
      {...props}
    >
      <path d={WING} fill={ink} />
      <path
        d="M14 18v16a14 14 0 0 0 28 0V26"
        stroke={ink}
        strokeWidth="8"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="28" cy="27" r="5.5" fill="#C99A2E" />
    </svg>
  );
}

/** Mark plus product name, for headers and footers. */
export function Logo({
  name,
  className,
  tone = 'default',
}: {
  name: string;
  className?: string;
  tone?: 'default' | 'inverted';
}) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark tone={tone} />
      <span
        className={cn(
          // Very small phones show the mark alone; the link keeps the name.
          'text-xl font-bold tracking-[-0.02em] max-[379px]:sr-only',
          tone === 'inverted' ? 'text-on-primary' : 'text-text',
        )}
      >
        {name}
      </span>
    </span>
  );
}
