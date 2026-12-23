'use client';

import { useAuth } from '@/api/auth';
import type { StudyStreakDto } from '@/api/enrolments';
import { Skeleton } from '@/ui/components/skeleton';
import { cn } from '@/ui/lib/utils';
import { CalendarDays, Clock, Flame, type LucideIcon } from 'lucide-react';
import { useFormatter, useNow, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Duration } from '@/components/common/duration';
import { HOME_TIME_ZONE } from './home-greeting';
import { useStudyStreak } from './home-queries';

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

function Stat({
  icon: Icon,
  tone,
  value,
  label,
}: {
  icon: LucideIcon;
  tone: 'accent' | 'primary';
  value: ReactNode;
  label: string;
}) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-0.5 px-2 text-center sm:flex-row sm:items-center sm:gap-3 sm:px-0 sm:text-left">
      <span
        aria-hidden="true"
        className={cn(
          'hidden size-10 shrink-0 items-center justify-center rounded-control sm:flex',
          tone === 'accent' ? 'bg-accent-soft text-accent-dark' : 'bg-primary-soft text-primary',
        )}
      >
        <Icon className="size-5" />
      </span>
      <dl className="flex min-w-0 flex-col-reverse">
        <dt className="text-[0.8125rem] text-text-muted">{label}</dt>
        <dd className="text-lg leading-tight font-semibold tracking-[-0.01em]" data-numeric>
          {value}
        </dd>
      </dl>
    </div>
  );
}

/** Streak, today and this week, beside the greeting (S-DASH-05). */
export function StudyStats() {
  const t = useTranslations('home.stats');
  const { status } = useAuth();
  const query = useStudyStreak();
  if (status === 'anonymous') return null;
  if (query.isPending) return <Skeleton className="h-[4.5rem] w-full rounded-card lg:w-[27rem]" />;
  if (query.isError) return null;
  const data = query.data;
  return (
    <section
      aria-label={t('label')}
      className="grid w-full grid-cols-3 divide-x divide-border rounded-card border border-border bg-surface py-3 sm:flex sm:w-auto sm:gap-6 sm:divide-x-0 sm:bg-background sm:px-5 lg:shrink-0"
    >
      <Stat
        icon={Flame}
        tone="accent"
        value={t('streak', { count: data.currentStreakDays })}
        label={t('streakLabel')}
      />
      <Stat
        icon={Clock}
        tone="primary"
        value={<Duration seconds={data.todaySeconds} />}
        label={t('todayLabel')}
      />
      <Stat
        icon={CalendarDays}
        tone="primary"
        value={<Duration seconds={data.last7DaysSeconds} />}
        label={t('weekLabel')}
      />
    </section>
  );
}

function WeekChart({ data }: { data: StudyStreakDto }) {
  const t = useTranslations('home.week');
  const format = useFormatter();
  const now = useNow({ updateInterval: 5 * 60_000 });
  const dates = lastSevenDates(now);
  const seconds = new Map(data.days.map((day) => [day.date, day.seconds]));
  const values = dates.map((date) => seconds.get(date) ?? 0);
  const max = Math.max(...values, 1);

  return (
    <ul aria-label={t('chartLabel')} className="grid h-32 grid-cols-7 items-end gap-2">
      {dates.map((date, index) => {
        const value = values[index] ?? 0;
        const today = index === dates.length - 1;
        const day = new Date(`${date}T12:00:00Z`);
        const label = format.dateTime(day, {
          weekday: 'long',
          day: 'numeric',
          month: 'short',
          timeZone: 'UTC',
        });
        return (
          <li key={date} className="group relative flex h-full flex-col items-center gap-2">
            <span className="sr-only">
              {label}: {value > 0 ? <Duration seconds={value} /> : t('none')}
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-8 z-10 rounded-control bg-text px-2 py-1 text-xs font-medium whitespace-nowrap text-surface opacity-0 shadow-raised transition-opacity group-hover:opacity-100"
            >
              {value > 0 ? <Duration seconds={value} /> : t('none')}
            </span>
            <span aria-hidden="true" className="flex w-full flex-1 items-end justify-center">
              <span
                className={cn(
                  'w-full max-w-7 rounded-t-[4px] transition-[height] duration-300 ease-calm',
                  value === 0
                    ? 'h-1 rounded-[2px] bg-border'
                    : today
                      ? 'bg-accent'
                      : 'bg-primary group-hover:bg-primary-hover',
                )}
                style={value === 0 ? undefined : { height: `${Math.max(8, (value / max) * 100)}%` }}
              />
            </span>
            <span
              aria-hidden="true"
              className={cn('text-xs', today ? 'font-semibold text-text' : 'text-text-muted')}
            >
              {format.dateTime(day, { weekday: 'short', timeZone: 'UTC' })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Study time per day for the last 7 days, today in gold (S-DASH-05). */
export function StudyWeek({ className }: { className?: string }) {
  const t = useTranslations('home.week');
  const query = useStudyStreak();
  if (query.isPending) return <Skeleton className={cn('h-64 w-full rounded-card', className)} />;
  if (query.isError) return null;
  const data = query.data;

  return (
    <section aria-labelledby="study-week" className={cn('flex flex-col gap-3', className)}>
      <h2 id="study-week" className="text-lg font-semibold md:text-xl">
        {t('title')}
      </h2>
      <div className="flex flex-1 flex-col gap-5 rounded-card border border-border bg-surface p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[1.625rem] leading-none font-semibold tracking-[-0.02em]" data-numeric>
            <Duration seconds={data.last7DaysSeconds} />
          </p>
          <p className="text-sm text-text-muted">{t('range')}</p>
        </div>
        <WeekChart data={data} />
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm text-text-muted">
          <p className="inline-flex items-center gap-1.5">
            <Flame aria-hidden="true" className="size-4 text-accent-dark" />
            {t.rich('inARow', { count: data.currentStreakDays, b: bold })}
          </p>
          <p>{t.rich('longest', { count: data.longestStreakDays, b: bold })}</p>
        </div>
      </div>
    </section>
  );
}
