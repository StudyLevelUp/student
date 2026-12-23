'use client';

import type { SubjectDto } from '@/api/catalog';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { ProgressBar } from '@/ui/components/progress-bar';
import { Skeleton } from '@/ui/components/skeleton';
import { cn } from '@/ui/lib/utils';
import { Play, PlayCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Image from 'next/image';
import { routes } from '@/lib/routes';
import { subjectName } from '@/shared/lib/format';
import { subjectVisual } from '@/shared/lib/subject-visual';
import { useContinueLearning } from './home-queries';

/**
 * Last course and lesson, with the time left in the lesson and the course's
 * progress (S-CAT-07). `subject` comes from My Courses when it has loaded.
 */
export function ContinueLearning({
  subject,
  className,
}: {
  subject?: SubjectDto | undefined;
  className?: string;
}) {
  const t = useTranslations('continueLearning');
  const locale = useLocale();
  const query = useContinueLearning();

  if (query.isPending) return <Skeleton className={cn('h-64 w-full rounded-card', className)} />;
  // Nothing to resume, or it failed to load: the block is optional, so hide it.
  const item = query.data;
  if (!item) return null;
  const done = item.progressPercent >= 100;
  const visual = subject ? subjectVisual(subject.code) : null;
  const Glyph = visual?.icon;
  const left =
    item.durationSeconds && item.durationSeconds > 0
      ? Math.ceil(Math.max(0, item.durationSeconds - item.resumePositionSeconds) / 60)
      : 0;
  const href = routes.lesson(item.courseId, item.lessonId);

  return (
    <section aria-labelledby="continue-learning" className={cn('flex flex-col gap-3', className)}>
      <h2 id="continue-learning" className="text-lg font-semibold md:text-xl">
        {t('title')}
      </h2>
      <div className="group grid flex-1 overflow-hidden rounded-card border border-border bg-surface transition-[box-shadow,border-color] duration-200 ease-calm hover:border-border-strong hover:shadow-raised sm:grid-cols-[minmax(0,19rem)_1fr]">
        <Link
          href={href}
          tabIndex={-1}
          aria-hidden="true"
          className={cn(
            'relative block aspect-video overflow-hidden sm:aspect-auto sm:min-h-56',
            visual?.className ?? 'bg-primary',
          )}
        >
          {item.thumbnailUrl ? (
            <Image
              src={item.thumbnailUrl}
              alt=""
              fill
              sizes="(min-width: 640px) 304px, 100vw"
              unoptimized
              className="object-cover"
            />
          ) : Glyph ? (
            <Glyph className="absolute top-1/2 right-6 size-24 -translate-y-1/2 text-white/15" />
          ) : null}
          <span className="absolute inset-0 m-auto flex size-14 items-center justify-center rounded-full bg-white text-primary shadow-raised transition-transform duration-200 ease-calm group-hover:scale-105">
            <Play className="ml-0.5 size-5 fill-current" />
          </span>
          {left > 0 && !done ? (
            <span className="absolute bottom-3 left-3 rounded-chip bg-black/60 px-2.5 py-1 text-[0.8125rem] font-semibold text-white backdrop-blur-sm">
              {t('minutesLeft', { minutes: left })}
            </span>
          ) : null}
        </Link>
        <div className="flex min-w-0 flex-col gap-4 p-4 md:p-6">
          <div className="flex min-w-0 flex-col gap-1">
            {subject ? (
              <p className="text-[0.8125rem] font-medium text-text-muted">
                {subjectName(subject, locale)}
              </p>
            ) : null}
            <p className="line-clamp-2 text-lg leading-snug font-semibold md:text-xl">
              {item.courseTitle}
            </p>
            <p className="truncate text-text-muted">
              <span className="sr-only">{t('lessonLabel')}: </span>
              {item.lessonTitle}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ProgressBar value={item.progressPercent} label={t('progress')} />
            <span className="text-sm whitespace-nowrap text-text-muted" data-numeric>
              {t('percent', { percent: Math.round(item.progressPercent) })}
            </span>
          </div>
          <div className="mt-auto flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button asChild fullWidth="mobile">
              <Link href={href}>
                <PlayCircle aria-hidden="true" className="size-4" />
                {done ? t('review') : t('resumeLesson')}
              </Link>
            </Button>
            <Button asChild variant="outline" fullWidth="mobile">
              <Link href={routes.course(item.courseSlug)}>{t('coursePage')}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
