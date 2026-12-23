'use client';

import { useAuth } from '@/api/auth';
import { useStudentProfile } from '@/api/profile';
import { brand } from '@/config/brand';
import { useFormatter, useNow, useTranslations } from 'next-intl';
import { firstName } from '@/shared/lib/user';

/** Students are in Sri Lanka; the study streak counts days there too. */
export const HOME_TIME_ZONE = 'Asia/Colombo';

type DayPart = 'Morning' | 'Afternoon' | 'Evening';

function dayPart(now: Date): DayPart {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: 'numeric',
      hourCycle: 'h23',
      timeZone: HOME_TIME_ZONE,
    }).format(now),
  );
  if (hour >= 4 && hour < 12) return 'Morning';
  if (hour >= 12 && hour < 17) return 'Afternoon';
  return 'Evening';
}

/**
 * Today's date, "Good evening, Nimal" and the student's exam year, stream and
 * medium from their profile. Before sign-in resolves it shows the general welcome.
 */
export function HomeGreeting() {
  const t = useTranslations();
  const format = useFormatter();
  const now = useNow({ updateInterval: 5 * 60_000 });
  const { user } = useAuth();
  const profile = useStudentProfile();
  const name = firstName(user);
  const part = dayPart(now);

  const details = profile.data
    ? [
        profile.data.alYear ? t('home.examYear', { year: profile.data.alYear }) : null,
        t('home.streamLine', { stream: t(`stream.${profile.data.stream}`) }),
        t(`medium.${profile.data.medium}`),
      ].filter(Boolean)
    : [];

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-medium text-text-muted" suppressHydrationWarning>
        {format.dateTime(now, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          timeZone: HOME_TIME_ZONE,
        })}
      </p>
      <h1
        className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] md:text-[2.5rem]"
        suppressHydrationWarning
      >
        {name
          ? t(`home.greeting${part}`, { name })
          : user
            ? t(`home.greeting${part}Plain`)
            : t('home.greeting', { app: brand.name })}
      </h1>
      {details.length > 0 ? (
        <p className="text-text-muted md:text-[1.0625rem]">{details.join(' · ')}</p>
      ) : (
        <p className="max-w-2xl text-text-muted md:text-[1.0625rem]">{t('home.intro')}</p>
      )}
    </div>
  );
}
