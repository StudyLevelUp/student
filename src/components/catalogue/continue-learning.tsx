'use client';

import { useAuth } from '@/api/auth';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { ProgressBar } from '@/ui/components/progress-bar';
import { Skeleton } from '@/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useEnrolmentsApi } from '@/api/enrolments';

/** Last course and lesson; the whole block resumes it (S-CAT-07). Signed-in only. */
export function ContinueLearning() {
  const t = useTranslations('continueLearning');
  const enrolments = useEnrolmentsApi();
  const { status, user } = useAuth();

  const query = useQuery({
    queryKey: queryKeys.continueLearning(user?.id ?? ''),
    queryFn: () => enrolments.continueLearning(),
    enabled: status === 'authenticated' && user !== null,
  });

  if (status !== 'authenticated') return null;
  if (query.isPending) return <Skeleton className="h-44 w-full rounded-card" />;
  // Nothing to resume, or it failed to load: the block is optional, so hide it.
  const item = query.data;
  if (!item) return null;
  const done = item.progressPercent >= 100;

  return (
    <section aria-labelledby="continue-learning" className="flex flex-col gap-3">
      <h2 id="continue-learning" className="text-lg font-semibold md:text-xl">
        {t('title')}
      </h2>
      <div className="group relative grid overflow-hidden rounded-card border border-border bg-surface transition-[box-shadow,border-color] duration-200 ease-calm hover:border-border-strong hover:shadow-raised sm:grid-cols-[minmax(0,18rem)_1fr]">
        <div className="relative hidden min-h-40 bg-primary sm:block">
          {item.thumbnailUrl ? (
            <Image
              src={item.thumbnailUrl}
              alt=""
              fill
              sizes="288px"
              unoptimized
              className="object-cover"
            />
          ) : null}
          <span className="absolute inset-0 m-auto flex size-14 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition-transform duration-200 ease-calm group-hover:scale-105">
            <Play aria-hidden="true" className="ml-0.5 size-6 fill-current" />
          </span>
        </div>
        <div className="flex min-w-0 flex-col gap-3 p-4 md:p-5">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="line-clamp-2 text-lg leading-snug font-semibold">{item.courseTitle}</p>
            <p className="truncate text-text-muted">
              <span className="sr-only">{t('lessonLabel')}: </span>
              {item.lessonTitle}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ProgressBar value={item.progressPercent} label={t('progress')} className="max-w-sm" />
            <span className="text-sm whitespace-nowrap text-text-muted" data-numeric>
              {t('percent', { percent: Math.round(item.progressPercent) })}
            </span>
          </div>
          <div className="mt-auto">
            <Button asChild fullWidth="mobile">
              <Link
                href={routes.lesson(item.courseId, item.lessonId)}
                className="after:absolute after:inset-0 after:content-['']"
              >
                <Play aria-hidden="true" className="size-4 fill-current" />
                {done ? t('review') : t('resume')}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
