'use client';

import { cn } from '@/ui/lib/utils';
import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';

/** Long text shows five lines first; short text shows whole, with no button. */
export function ReadMore({ text, threshold = 420 }: { text: string; threshold?: number }) {
  const t = useTranslations('course');
  const id = useId();
  const [open, setOpen] = useState(false);
  const long = text.length > threshold;

  return (
    <div className="flex flex-col gap-2">
      <p
        id={id}
        className={cn('leading-[1.75] whitespace-pre-line', long && !open && 'line-clamp-5')}
      >
        {text}
      </p>
      {long ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            setOpen((value) => !value);
          }}
          className="inline-flex min-h-11 items-center gap-1 self-start font-semibold text-primary underline-offset-4 hover:underline md:min-h-9"
        >
          {open ? t('readLess') : t('readMore')}
          <ChevronDown
            aria-hidden="true"
            className={cn('size-4 transition-transform', open && 'rotate-180')}
          />
        </button>
      ) : null}
    </div>
  );
}
