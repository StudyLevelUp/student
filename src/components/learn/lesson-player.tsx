'use client';

import { isApiError } from '@/api/core';
import type { CourseOutlineDto } from '@/api/enrolments';
import type { LessonDetailDto, LessonProgressDto } from '@/api/lessons';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Dialog, DialogContent, DialogTitle } from '@/ui/components/dialog';
import { Spinner } from '@/ui/components/spinner';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Circle,
  ListTree,
  PanelLeftClose,
  PanelLeftOpen,
  VideoOff,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { syllabusTitle } from '@/shared/lib/format';
import { outlineLessons, startPosition, withLessonStatus } from '@/lib/player';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { LessonTabs } from './lesson-tabs';
import { LessonVideo } from './lesson-video';
import { PlayerOutline } from './player-outline';
import { ReportDialog } from './report-dialog';
import { useProgressHeartbeat } from './use-progress-heartbeat';
import { useEnrolmentsApi } from '@/api/enrolments';
import { useLessonsApi } from '@/api/lessons';

/** Signed file and image URLs live 5 minutes: refresh the lesson before they expire. */
const LESSON_REFRESH_MS = 4 * 60_000;
/**
 * The lesson player (S-PLY-01 to S-PLY-13): video, outline, materials,
 * progress and completion. Loads the course outline and the lesson, then
 * hands over to the layout once both are in.
 */
export function LessonPlayer({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const t = useTranslations('player');
  const tc = useTranslations('common');
  const enrolments = useEnrolmentsApi();
  const lessons = useLessonsApi();

  const outline = useQuery({
    queryKey: queryKeys.outline(courseId),
    queryFn: () => enrolments.outline(courseId),
  });
  const lesson = useQuery({
    queryKey: queryKeys.lesson(lessonId),
    queryFn: () => lessons.get(lessonId),
    staleTime: LESSON_REFRESH_MS,
    refetchInterval: LESSON_REFRESH_MS,
    retry: (count, error) => !isApiError(error) && count < 2,
  });

  const error = outline.error ?? lesson.error;
  if (error) {
    if (isApiError(error, 'ENROLMENT_REQUIRED') || (isApiError(error) && error.status === 403)) {
      return (
        <PlayerMessage>
          <EmptyState
            title={t('notEnrolledTitle')}
            description={t('notEnrolledText')}
            action={
              lesson.data ? (
                <Button asChild>
                  <Link href={routes.course(lesson.data.course.slug)}>{t('goToCourse')}</Link>
                </Button>
              ) : (
                <Button asChild>
                  <Link href="/">{tc('goHome')}</Link>
                </Button>
              )
            }
          />
        </PlayerMessage>
      );
    }
    if (isApiError(error) && error.status === 404) {
      return (
        <PlayerMessage>
          <EmptyState
            title={t('notFoundTitle')}
            action={
              <Button asChild>
                <Link href={routes.myCourses}>{t('backToCourses')}</Link>
              </Button>
            }
          />
        </PlayerMessage>
      );
    }
    return (
      <PlayerMessage>
        <ErrorState
          title={t('loadError')}
          action={
            <Button
              onClick={() => {
                void outline.refetch();
                void lesson.refetch();
              }}
            >
              {tc('retry')}
            </Button>
          }
        />
      </PlayerMessage>
    );
  }

  if (!outline.data || !lesson.data) {
    return (
      <div role="status" className="flex flex-1 flex-col items-center justify-center gap-3 py-24">
        <Spinner className="size-8 text-primary" />
        <span className="text-text-muted">{tc('loading')}</span>
      </div>
    );
  }

  // The lesson belongs to another course: the URL was edited by hand.
  if (lesson.data.course.id !== courseId) {
    return (
      <PlayerMessage>
        <EmptyState
          title={t('notFoundTitle')}
          action={
            <Button asChild>
              <Link href={routes.lesson(lesson.data.course.id, lesson.data.id)}>
                {t('goToCourse')}
              </Link>
            </Button>
          }
        />
      </PlayerMessage>
    );
  }

  return <PlayerLayout key={lessonId} outline={outline.data} lesson={lesson.data} />;
}

function PlayerMessage({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-2xl px-4 py-10">{children}</div>;
}

function PlayerLayout({ outline, lesson }: { outline: CourseOutlineDto; lesson: LessonDetailDto }) {
  const t = useTranslations('player');
  const tc = useTranslations('common');
  const locale = useLocale();
  const lessons = useLessonsApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const searchParams = useSearchParams();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  // Fixed for this lesson: refetching the lesson must not move the video.
  const [startAt] = useState(() => startPosition(lesson, searchParams.get('t')));
  const [seconds, setSeconds] = useState(startAt);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const hasVideo = lesson.video !== null;
  const status = lesson.progress.status;

  // The current time drives the on-screen question and the active chapter.
  useEffect(() => {
    if (!hasVideo) return;
    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (video) setSeconds(Math.floor(video.currentTime));
    }, 500);
    return () => {
      window.clearInterval(timer);
    };
  }, [hasVideo]);

  const seek = useCallback((to: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = to;
    setSeconds(Math.floor(to));
    void video.play().catch(() => undefined);
    video.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);

  /** Puts a new progress answer into the caches and celebrates completion. */
  const applyProgress = useCallback(
    (progress: LessonProgressDto, previous: LessonProgressDto['status']) => {
      queryClient.setQueryData<LessonDetailDto>(queryKeys.lesson(lesson.id), (old) =>
        old ? { ...old, progress } : old,
      );
      queryClient.setQueryData<CourseOutlineDto>(queryKeys.outline(outline.courseId), (old) =>
        old
          ? withLessonStatus(old, lesson.id, progress.status, progress.resumePositionSeconds)
          : old,
      );
      if (progress.status === previous) return;
      // Status changed: My Courses and Continue learning are out of date.
      void queryClient.invalidateQueries({ queryKey: ['my-courses'] });
      void queryClient.invalidateQueries({ queryKey: ['continue-learning'] });
      if (progress.status === 'COMPLETED') {
        if (progress.courseCompleted) {
          toast.success(t('courseCompleted'));
          void queryClient.invalidateQueries({ queryKey: queryKeys.outline(outline.courseId) });
        } else {
          toast.success(t('lessonCompleted'));
        }
      }
    },
    [queryClient, lesson.id, outline.courseId, t],
  );

  // Read the status from the cache at answer time, not the one from this render.
  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useProgressHeartbeat({
    lessonId: lesson.id,
    videoRef,
    enabled: hasVideo,
    onProgress: (progress) => {
      applyProgress(progress, statusRef.current);
    },
  });

  const completion = useMutation({
    mutationFn: async (complete: boolean) => {
      return lessons.setCompleted(lesson.id, complete);
    },
    onMutate: (complete) => {
      const previous = lesson.progress;
      const optimistic: LessonProgressDto = {
        ...previous,
        status: complete ? 'COMPLETED' : 'IN_PROGRESS',
        completedAt: complete ? new Date().toISOString() : null,
        completionMethod: complete ? 'MANUAL' : null,
      };
      queryClient.setQueryData<LessonDetailDto>(queryKeys.lesson(lesson.id), (old) =>
        old ? { ...old, progress: optimistic } : old,
      );
      return { previous };
    },
    onSuccess: (progress, _complete, context) => {
      applyProgress(progress, context.previous.status);
    },
    onError: (error, _complete, context) => {
      if (context) {
        queryClient.setQueryData<LessonDetailDto>(queryKeys.lesson(lesson.id), (old) =>
          old ? { ...old, progress: context.previous } : old,
        );
      }
      toast.error(errorMessage(error));
    },
  });

  const isCompleted = status === 'COMPLETED';
  const labels = lesson.syllabusLabels.map((label) => syllabusTitle(label, locale));
  const findTitle = (id: string | null | undefined) =>
    id ? (outlineLessons(outline).find((item) => item.id === id)?.title ?? null) : null;
  const previousTitle = findTitle(lesson.previousLessonId);
  const nextTitle = findTitle(lesson.nextLessonId);

  const outlinePanel = (onNavigate?: () => void) => (
    <PlayerOutline
      outline={outline}
      currentLessonId={lesson.id}
      chapters={lesson.chapters}
      onSeek={(to) => {
        onNavigate?.();
        seek(to);
      }}
      onNavigate={onNavigate}
    />
  );

  return (
    <div className="flex flex-1 flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-2 border-b border-border bg-surface px-2 py-1.5 md:px-4">
        <Button asChild variant="ghost" size="sm">
          <Link href={routes.myCourses}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            <span className="hidden sm:inline">{t('backToCourses')}</span>
          </Link>
        </Button>
        <p className="min-w-0 flex-1 truncate font-semibold">{outline.title}</p>
        <Button
          variant="ghost"
          size="sm"
          className="hidden lg:inline-flex"
          aria-expanded={sidebarOpen}
          aria-controls="player-outline"
          onClick={() => {
            setSidebarOpen((open) => !open);
          }}
        >
          {sidebarOpen ? (
            <PanelLeftClose aria-hidden="true" className="size-4" />
          ) : (
            <PanelLeftOpen aria-hidden="true" className="size-4" />
          )}
          {sidebarOpen ? t('hideOutline') : t('showOutline')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="lg:hidden"
          onClick={() => {
            setSheetOpen(true);
          }}
        >
          <ListTree aria-hidden="true" className="size-4" />
          {t('courseContent')}
        </Button>
      </div>

      {outline.courseStatus === 'UNPUBLISHED' ? (
        <p className="bg-warning-soft px-4 py-2 text-center text-sm">{t('unpublished')}</p>
      ) : null}

      <div className="flex flex-1">
        {sidebarOpen ? (
          <aside
            id="player-outline"
            className="hidden w-80 shrink-0 overflow-y-auto border-r border-border bg-surface p-3 lg:sticky lg:top-0 lg:block lg:max-h-[calc(100dvh-3.25rem)]"
          >
            {outlinePanel()}
          </aside>
        ) : null}

        <div className="flex w-full min-w-0 flex-col">
          <div className="bg-stage">
            {/* As wide as the column allows, but never taller than the screen below the header. */}
            <div className="mx-auto w-full max-w-[calc((100dvh-3.25rem)*16/9)]">
              {hasVideo ? (
                <LessonVideo
                  lessonId={lesson.id}
                  startAt={startAt}
                  posterUrl={lesson.video?.thumbnailUrl ?? null}
                  videoRef={videoRef}
                />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-surface-muted px-6 text-center text-text-muted">
                  <VideoOff aria-hidden="true" className="size-10" />
                  {t('noVideo')}
                </div>
              )}
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-4 px-4 py-5 md:px-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0">
                {labels.length > 0 ? (
                  <p className="text-sm text-text-muted">{labels.join(' › ')}</p>
                ) : (
                  <p className="text-sm text-text-muted">
                    {lesson.unit.title} › {lesson.subunit.title}
                  </p>
                )}
                <h1 className="text-xl font-bold md:text-2xl">{lesson.title}</h1>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  variant={isCompleted ? 'secondary' : 'primary'}
                  aria-pressed={isCompleted}
                  disabled={completion.isPending}
                  onClick={() => {
                    completion.mutate(!isCompleted);
                  }}
                  title={isCompleted ? t('markIncomplete') : undefined}
                >
                  {isCompleted ? (
                    <CircleCheck aria-hidden="true" className="size-5" />
                  ) : (
                    <Circle aria-hidden="true" className="size-5" />
                  )}
                  {isCompleted ? t('completed') : t('markComplete')}
                </Button>
                <ReportDialog
                  lessonId={lesson.id}
                  positionSeconds={() => videoRef.current?.currentTime ?? 0}
                />
              </div>
            </div>

            <nav aria-label={t('lessonNav')} className="flex items-center justify-between gap-2">
              {lesson.previousLessonId ? (
                <Button asChild variant="outline" size="sm">
                  <Link
                    href={routes.lesson(outline.courseId, lesson.previousLessonId)}
                    aria-label={
                      previousTitle ? t('previousLesson', { title: previousTitle }) : undefined
                    }
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                    {t('previous')}
                  </Link>
                </Button>
              ) : (
                <span />
              )}
              {lesson.nextLessonId ? (
                <Button asChild variant={isCompleted ? 'primary' : 'outline'} size="sm">
                  <Link
                    href={routes.lesson(outline.courseId, lesson.nextLessonId)}
                    aria-label={nextTitle ? t('nextLesson', { title: nextTitle }) : undefined}
                  >
                    {t('next')}
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </Link>
                </Button>
              ) : null}
            </nav>

            <LessonTabs lesson={lesson} seconds={seconds} onSeek={seek} />
          </div>
        </div>
      </div>

      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogContent
          closeLabel={tc('close')}
          className={cn('max-h-[85dvh] p-4 pt-5', 'sm:max-w-lg')}
        >
          <DialogTitle className="mb-3 pr-12 text-lg">{t('courseContent')}</DialogTitle>
          {outlinePanel(() => {
            setSheetOpen(false);
          })}
        </DialogContent>
      </Dialog>
    </div>
  );
}
