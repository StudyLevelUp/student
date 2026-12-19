import type { ComingSoonItemDto } from '@/api/catalog';
import { Badge } from '@/ui/components/badge';
import { CalendarClock } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { subjectName } from '@/shared/lib/format';

/** "Coming soon" courses and subjects, scrolling sideways on phones (S-CAT-05). */
export function ComingSoonRow({ items }: { items: readonly ComingSoonItemDto[] }) {
  const t = useTranslations('home');
  const locale = useLocale();
  const format = useFormatter();
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="coming-soon" className="flex flex-col gap-4">
      <h2 id="coming-soon" className="text-lg font-semibold md:text-xl">
        {t('comingSoonTitle')}
      </h2>
      <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex w-72 shrink-0 snap-start flex-col gap-2 rounded-card border border-border bg-surface p-4"
          >
            {item.subject ? (
              <Badge className="self-start">{subjectName(item.subject, locale)}</Badge>
            ) : null}
            <h3 className="font-semibold">{item.title}</h3>
            {item.description ? (
              <p className="line-clamp-3 text-sm text-text-muted">{item.description}</p>
            ) : null}
            {item.expectedLaunch ? (
              <p className="mt-auto inline-flex items-center gap-1.5 pt-1 text-sm text-text-muted">
                <CalendarClock aria-hidden="true" className="size-4" />
                {t('comingSoonLaunch', {
                  date: format.dateTime(new Date(`${item.expectedLaunch}T00:00:00`), {
                    year: 'numeric',
                    month: 'long',
                  }),
                })}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
