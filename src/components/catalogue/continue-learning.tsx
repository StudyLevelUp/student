'use client';

import type { MyCourseDto } from '@/api/enrolments';
import { Link } from '@/i18n/navigation';
import { LessonDrawing } from '@/shared/components/lesson-drawing';
import { SubjectThumbnail } from '@/shared/components/subject-thumbnail';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { cn } from '@/ui/lib/utils';
import { Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { routes } from '@/lib/routes';
import { useContinueLearning } from './home-queries';

/**
 * The lesson to go on with, on yellow: the one thing to do on Home (S-CAT-07).
 * `course` comes from My courses when it has loaded.
 */
export function ContinueLearning({
  course,
  className,
}: {
  course?: MyCourseDto | undefined;
  className?: string;
}) {
  const t = useTranslations('continueLearning');
  const query = useContinueLearning();

  if (query.isPending) return <Skeleton className={cn('min-h-64 rounded-card', className)} />;
  // Nothing to resume, or it failed to load: the block is optional, so hide it.
  const item = query.data;
  if (!item) return null;
  const done = item.progressPercent >= 100;
  const left =
    item.durationSeconds && item.durationSeconds > 0
      ? Math.ceil(Math.max(0, item.durationSeconds - item.resumePositionSeconds) / 60)
      : 0;
  const subject = course?.course.subject;

  return (
    <section
      aria-label={t('title')}
      className={cn(
        'grid overflow-hidden rounded-card bg-highlight sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]',
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-1.5 p-5 md:p-6">
        <p className="text-sm font-medium">{item.courseTitle}</p>
        <h2 className="line-clamp-3 text-2xl leading-tight font-semibold tracking-[-0.025em] md:text-[1.75rem]">
          {item.lessonTitle}
        </h2>
        <p className="text-sm">
          {[
            course
              ? t('lessonsDone', { done: course.lessonsCompleted, total: course.lessonsTotal })
              : null,
            left > 0 && !done ? t('minutesLeft', { minutes: left }) : null,
          ]
            .filter(Boolean)
            .join(' ')}
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-6">
          <Button asChild>
            <Link href={routes.lesson(item.courseId, item.lessonId)}>
              <Play aria-hidden="true" className="size-4 fill-current" />
              {done ? t('review') : t('resumeLesson')}
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="border-text bg-transparent hover:bg-highlight-hover"
          >
            <Link href={routes.courseProgress(item.courseId)}>{t('seeProgress')}</Link>
          </Button>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="relative order-first flex aspect-[16/8] items-center justify-center overflow-hidden bg-stage sm:order-none sm:aspect-auto sm:min-h-64"
      >
        {item.thumbnailUrl ? (
          <Image
            src={item.thumbnailUrl}
            alt=""
            fill
            sizes="(min-width: 640px) 300px, 100vw"
            unoptimized
            className="object-cover"
          />
        ) : subject?.code === 'COMBINED_MATHS' ? (
          <LessonDrawing className="h-full max-w-none p-5" />
        ) : (
          <SubjectThumbnail
            subject={subject ?? null}
            seed={item.courseId}
            className="absolute inset-0"
          />
        )}
      </div>
    </section>
  );
}
