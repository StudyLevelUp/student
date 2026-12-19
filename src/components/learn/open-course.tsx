'use client';

import { isApiError } from '@/api/core';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Spinner } from '@/ui/components/spinner';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { outlineLessons } from '@/lib/player';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useEnrolmentsApi } from '@/api/enrolments';

/**
 * Sends the student to the lesson to continue: the last one opened, else the
 * first lesson. Shares the outline query with the player, so the player
 * opens without loading it again.
 */
export function OpenCourse({ courseId }: { courseId: string }) {
  const t = useTranslations('player');
  const tc = useTranslations('common');
  const enrolments = useEnrolmentsApi();
  const router = useRouter();
  const outline = useQuery({
    queryKey: queryKeys.outline(courseId),
    queryFn: () => enrolments.outline(courseId),
    retry: (count, error) => !isApiError(error) && count < 2,
  });

  const firstLessonId = outline.data ? outlineLessons(outline.data)[0]?.id : undefined;
  const target = outline.data?.currentLessonId ?? firstLessonId;

  useEffect(() => {
    if (target) router.replace(routes.lesson(courseId, target));
  }, [target, courseId, router]);

  if (outline.isError) {
    const { error } = outline;
    const notEnrolled = isApiError(error) && (error.status === 403 || error.status === 404);
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10">
        {notEnrolled ? (
          <EmptyState
            title={t('notEnrolledTitle')}
            description={t('notEnrolledText')}
            action={
              <Button asChild>
                <Link href={routes.myCourses}>{t('backToCourses')}</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState
            title={t('loadError')}
            action={<Button onClick={() => void outline.refetch()}>{tc('retry')}</Button>}
          />
        )}
      </div>
    );
  }

  if (outline.data && !target) {
    // Enrolled, but the course has no lessons yet.
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10">
        <EmptyState
          title={outline.data.title}
          description={t('noVideo')}
          action={
            <Button asChild>
              <Link href={routes.myCourses}>{t('backToCourses')}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-3 py-24">
      <Spinner className="size-8 text-primary" />
      <span className="text-text-muted">{tc('loading')}</span>
    </div>
  );
}
