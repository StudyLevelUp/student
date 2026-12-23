import type { ComingSoonItemDto } from '@/api/catalog';
import { cn } from '@/ui/lib/utils';
import { CalendarClock } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { subjectName } from '@/shared/lib/format';
import { subjectVisual } from '@/shared/lib/subject-visual';

/** "Coming soon" courses and subjects, scrolling sideways on phones (S-CAT-05). */
export function ComingSoonRow({ items }: { items: readonly ComingSoonItemDto[] }) {
  const t = useTranslations('home');
  const locale = useLocale();
  const format = useFormatter();
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="coming-soon" className="flex flex-col gap-4">
      <h2 id="coming-soon" className="text-lg font-semibold tracking-[-0.02em] md:text-[1.375rem]">
        {t('comingSoonTitle')}
      </h2>
      <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3">
        {items.map((item) => {
          const visual = item.subject ? subjectVisual(item.subject.code) : null;
          const Icon = visual?.icon;
          return (
            <li
              key={item.id}
              className="flex w-72 shrink-0 snap-start gap-3.5 rounded-card border border-dashed border-border-strong bg-surface p-4 md:w-auto md:p-[18px]"
            >
              {Icon ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    'inline-flex size-11 shrink-0 items-center justify-center rounded-control text-on-primary',
                    visual.className,
                  )}
                >
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
              ) : null}
              <div className="flex min-w-0 flex-col gap-1">
                {item.subject ? (
                  <span className="text-xs font-medium text-text-muted">
                    {subjectName(item.subject, locale)}
                  </span>
                ) : null}
                <h3 className="leading-snug font-semibold">{item.title}</h3>
                {item.description ? (
                  <p className="line-clamp-2 text-sm text-text-muted">{item.description}</p>
                ) : null}
                {item.expectedLaunch ? (
                  <p className="mt-1.5 inline-flex items-center gap-1.5 self-start rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-dark">
                    <CalendarClock aria-hidden="true" className="size-3.5" />
                    {t('comingSoonLaunch', {
                      date: format.dateTime(new Date(`${item.expectedLaunch}T00:00:00`), {
                        year: 'numeric',
                        month: 'long',
                      }),
                    })}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
