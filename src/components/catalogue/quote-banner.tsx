'use client';

import type { QuoteDto } from '@/api/catalog';
import { Quote } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

const ROTATE_MS = 9000;

/**
 * Rotating motivational quote (S-CAT-06), one quiet line under the greeting. Pauses while hovered or focused,
 * and does not rotate on its own for people who prefer reduced motion.
 */
export function QuoteBanner({ quotes }: { quotes: readonly QuoteDto[] }) {
  const t = useTranslations('home');
  const usable = quotes.filter((quote) => quote.quoteText);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || usable.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % usable.length);
    }, ROTATE_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [paused, usable.length]);

  const quote = usable[index % Math.max(usable.length, 1)];
  if (!quote) return null;

  return (
    <section
      aria-label={t('quotesLabel')}
      onMouseEnter={() => {
        setPaused(true);
      }}
      onMouseLeave={() => {
        setPaused(false);
      }}
      onFocus={() => {
        setPaused(true);
      }}
      onBlur={() => {
        setPaused(false);
      }}
      className="flex max-w-3xl items-start gap-2.5 text-text-muted"
    >
      <Quote aria-hidden="true" className="mt-1.5 size-4 shrink-0 text-text-muted/70" />
      <figure key={quote.id} className="flex-1 animate-in duration-200 fade-in-0">
        <blockquote className="leading-relaxed">{quote.quoteText}</blockquote>
        {quote.attribution ? (
          <figcaption className="text-sm">— {quote.attribution}</figcaption>
        ) : null}
      </figure>
      {usable.length > 1 ? (
        <button
          type="button"
          onClick={() => {
            setIndex((value) => (value + 1) % usable.length);
          }}
          className="-my-2 inline-flex min-h-11 shrink-0 items-center rounded-control px-2 text-sm font-medium text-primary hover:bg-primary-soft"
        >
          {t('nextQuote')}
        </button>
      ) : null}
    </section>
  );
}
