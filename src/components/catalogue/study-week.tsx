'use client';

import type { StudyStreakDto } from '@/api/enrolments';
import { Skeleton } from '@/ui/components/skeleton';
import { cn } from '@/ui/lib/utils';
import { useNow, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Duration } from '@/components/common/duration';
import { HOME_TIME_ZONE } from './home-greeting';
import { useStudyStreak } from './home-queries';
import { useDateFormat } from '@/lib/use-date-format';

const DAY_MS = 86_400_000;
const bold = (chunks: ReactNode) => <strong className="font-semibold text-text">{chunks}</strong>;

/** The last 7 Sri Lanka dates, oldest first, as YYYY-MM-DD. */
function lastSevenDates(now: Date): string[] {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: HOME_TIME_ZONE }).format(now);
  const base = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: 7 }, (_, index) =>
    new Date(base - (6 - index) * DAY_MS).toISOString().slice(0, 10),
  );
}

function WeekChart({ data }: { data: StudyStreakDto }) {
  const t = useTranslations('home.week');
  const formatDate = useDateFormat();
  const now = useNow({ updateInterval: 5 * 60_000 });
  const dates = lastSevenDates(now);
  const seconds = new Map(data.days.map((day) => [day.date, day.seconds]));
  const values = dates.map((date) => seconds.get(date) ?? 0);
  const max = Math.max(...values, 1);

  return (
    <ul aria-label={t('chartLabel')} className="mt-auto grid h-30 grid-cols-7 items-end gap-2">
      {dates.map((date, index) => {
        const value = values[index] ?? 0;
        const today = index === dates.length - 1;
        const day = new Date(`${date}T12:00:00Z`);
        const label = formatDate(day, {
          weekday: 'long',
          day: 'numeric',
          month: 'short',
          timeZone: 'UTC',
        });
        return (
          <li key={date} className="group relative flex h-full flex-col items-center gap-1.5">
            <span className="sr-only">
              {label}: {value > 0 ? <Duration seconds={value} /> : t('none')}
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-8 z-10 rounded-inner bg-text px-2 py-1 text-xs font-medium whitespace-nowrap text-surface opacity-0 transition-opacity group-hover:opacity-100"
            >
              {value > 0 ? <Duration seconds={value} /> : t('none')}
            </span>
            <span aria-hidden="true" className="flex w-full flex-1 items-end justify-center">
              <span
                className={cn(
                  'w-full max-w-[1.375rem] rounded-t-[3px] transition-[height] duration-300 ease-calm',
                  value === 0 ? 'h-[3px] bg-track' : 'bg-chart',
                )}
                style={value === 0 ? undefined : { height: `${Math.max(8, (value / max) * 100)}%` }}
              />
            </span>
            <span
              aria-hidden="true"
              className={cn(
                'text-xs whitespace-nowrap',
                today ? 'font-semibold text-text' : 'text-text-muted',
              )}
            >
              {today ? t('today') : formatDate(day, { weekday: 'short', timeZone: 'UTC' })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Study time per day for the last 7 days, and the streak (S-DASH-05). */
export function StudyWeek({ className }: { className?: string }) {
  const t = useTranslations('home.week');
  const query = useStudyStreak();
  if (query.isPending) return <Skeleton className={cn('min-h-64 rounded-card', className)} />;
  if (query.isError) return null;
  const data = query.data;

  return (
    <section
      aria-labelledby="study-week"
      className={cn(
        'flex min-h-64 flex-col gap-2 rounded-card border border-border bg-surface p-5',
        className,
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="study-week" className="text-[1.0625rem] font-semibold">
          {t('title')}
        </h2>
        <p className="text-sm text-text-muted">{t('range')}</p>
      </div>
      <p className="text-[1.625rem] leading-tight font-semibold tracking-[-0.02em]" data-numeric>
        <Duration seconds={data.last7DaysSeconds} />
      </p>
      <WeekChart data={data} />
      <p className="mt-1 border-t border-border pt-3 text-sm">
        {t.rich('inARow', { count: data.currentStreakDays, b: bold })}{' '}
        {data.longestStreakDays > 0 ? (
          <span className="text-text-muted">{t('longest', { count: data.longestStreakDays })}</span>
        ) : null}
      </p>
    </section>
  );
}
