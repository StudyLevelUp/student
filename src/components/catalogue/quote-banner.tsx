'use client';

import type { QuoteDto } from '@/api/catalog';
import { useNow, useTranslations } from 'next-intl';
import { HOME_TIME_ZONE } from './home-greeting';

/** Days since 1970 on the Sri Lankan calendar, so the quote changes at midnight there. */
function dayNumber(now: Date): number {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: HOME_TIME_ZONE }).format(now);
  return Math.floor(Date.parse(date) / 86_400_000);
}

/** One motivational line under the greeting (S-CAT-06): the same all day, the next one tomorrow. */
export function QuoteBanner({ quotes }: { quotes: readonly QuoteDto[] }) {
  const t = useTranslations('home');
  const now = useNow({ updateInterval: 5 * 60_000 });
  const usable = quotes.filter((quote) => quote.quoteText);
  const quote = usable[dayNumber(now) % Math.max(usable.length, 1)];
  if (!quote) return null;

  return (
    <figure aria-label={t('quotesLabel')} className="mt-3">
      <blockquote className="text-ui" suppressHydrationWarning>
        {quote.quoteText}
      </blockquote>
      {quote.attribution ? (
        <figcaption className="text-sm text-text-muted" suppressHydrationWarning>
          {quote.attribution}
        </figcaption>
      ) : null}
    </figure>
  );
}
