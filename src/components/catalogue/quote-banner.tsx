'use client';

import type { QuoteDto } from '@/api/catalog';
import { RotateCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

/** One motivational line under the greeting (S-CAT-06), with a button for the next one. */
export function QuoteBanner({ quotes }: { quotes: readonly QuoteDto[] }) {
  const t = useTranslations('home');
  const usable = quotes.filter((quote) => quote.quoteText);
  const [index, setIndex] = useState(0);
  const quote = usable[index % Math.max(usable.length, 1)];
  if (!quote) return null;

  return (
    <section aria-label={t('quotesLabel')} className="mt-0.5 flex items-start gap-1">
      <figure key={quote.id} aria-live="polite" className="animate-in py-2 duration-200 fade-in-0">
        <blockquote className="text-ui">{quote.quoteText}</blockquote>
        {quote.attribution ? (
          <figcaption className="text-sm text-text-muted">{quote.attribution}</figcaption>
        ) : null}
      </figure>
      {usable.length > 1 ? (
        <button
          type="button"
          aria-label={t('nextQuote')}
          title={t('nextQuote')}
          onClick={() => {
            setIndex((value) => (value + 1) % usable.length);
          }}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-control hover:bg-surface-muted"
        >
          <RotateCw aria-hidden="true" className="size-4" />
        </button>
      ) : null}
    </section>
  );
}
