'use client';

import { isApiError } from '@/api/core';
import type { CourseOutlineDto } from '@/api/enrolments';
import type { LessonDetailDto, LessonProgressDto } from '@/api/lessons';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Dialog, DialogContent, DialogTitle } from '@/ui/components/dialog';
import { LoadingState } from '@/ui/components/spinner';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Keyboard,
  Maximize,
  Menu,
  Minimize,
  PanelLeft,
  VideoOff,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { StatusMark } from '@/components/common/status-mark';
import {
  activeChapterIndex,
  clockTime,
  outlineLessons,
  startPosition,
  withLessonStatus,
} from '@/lib/player';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { LessonNotes, useLessonNotes, type LessonNotesHandle } from './lesson-notes';
import { LessonEnd, LessonQuizzes, ShortcutsDialog } from './lesson-parts';
import { LessonTabs, lessonShowsQuestion } from './lesson-tabs';
import { LessonVideo } from './lesson-video';
import { PlayerOutline, useShortDuration } from './player-outline';
import { ReportDialog } from './report-dialog';
import { useProgressHeartbeat } from './use-progress-heartbeat';
import { useVideoQuestions } from './use-video-questions';
import { VideoQuestion, VideoQuestionOverlay } from './video-question';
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
      <div className="flex flex-1 items-center justify-center py-24">
        <LoadingState label={tc('loading')} />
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
  const shortDuration = useShortDuration();
  const lessons = useLessonsApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const searchParams = useSearchParams();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const notesRef = useRef<LessonNotesHandle>(null);
  // Fixed for this lesson: refetching the lesson must not move the video.
  const [startAt] = useState(() => startPosition(lesson, searchParams.get('t')));
  const [seconds, setSeconds] = useState(startAt);
  const [ended, setEnded] = useState(false);
  const [endDismissed, setEndDismissed] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [focus, setFocus] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [tab, setTab] = useState(() => (lessonShowsQuestion(lesson) ? 'question' : 'notes'));
  const notes = useLessonNotes(lesson.id);
  const hasVideo = lesson.video !== null;
  const status = lesson.progress.status;
  const duration = lesson.video?.durationSeconds ?? 0;

  // The current time drives the on-screen question, the chapters and the end screen.
  useEffect(() => {
    if (!hasVideo) return;
    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video) return;
      setSeconds(Math.floor(video.currentTime));
      setEnded(video.ended);
      // Playing again after the end screen was closed: show it again next time.
      if (!video.ended) setEndDismissed(false);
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

  const { current: videoQuestion, show: showVideoQuestion } = useVideoQuestions({
    lessonId: lesson.id,
    questions: lesson.videoQuestions,
    videoRef,
  });

  const openNote = useCallback(() => {
    setTab('notes');
    const at = hasVideo ? Math.floor(videoRef.current?.currentTime ?? 0) : null;
    // After the tab shows, so the box can take the cursor.
    window.requestAnimationFrame(() => {
      notesRef.current?.open(at);
    });
  }, [hasVideo]);

  // Page keys: N adds a note, ? lists the shortcuts, Esc leaves focus mode.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) {
        return;
      }
      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        openNote();
      } else if (event.key === '?') {
        event.preventDefault();
        setShortcutsOpen(true);
      } else if (event.key === 'Escape' && focus && !document.fullscreenElement) {
        setFocus(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openNote, focus]);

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
  const allLessons = outlineLessons(outline);
  const position = allLessons.findIndex((item) => item.id === lesson.id) + 1;
  const titleOf = (id: string | null | undefined) =>
    id ? (allLessons.find((item) => item.id === id)?.title ?? null) : null;
  const previousTitle = titleOf(lesson.previousLessonId);
  const nextTitle = titleOf(lesson.nextLessonId);
  const showSidebar = sidebarOpen && !focus;
  const firstQuiz = lesson.quizzes[0] ?? null;
  const activeChapter = activeChapterIndex(lesson.chapters, seconds);

  // Title, chapters and quizzes line up with the video, whose height never
  // takes more than the screen minus room for the title.
  const column = 'mx-auto w-full md:max-w-[max(40rem,calc((100dvh-14rem)*16/9))]';

  const completeButton = (className: string, label: string) => (
    <Button
      variant="outline"
      aria-pressed={isCompleted}
      disabled={completion.isPending}
      onClick={() => {
        completion.mutate(!isCompleted);
      }}
      title={isCompleted ? t('markIncomplete') : undefined}
      className={className}
    >
      {isCompleted ? <StatusMark state="done" /> : <Check aria-hidden="true" className="size-4" />}
      {isCompleted ? t('completed') : label}
    </Button>
  );
  const previousButton = lesson.previousLessonId ? (
    <Button asChild variant="outline" size="icon">
      <Link
        href={routes.lesson(outline.courseId, lesson.previousLessonId)}
        aria-label={previousTitle ? t('previousLesson', { title: previousTitle }) : t('previous')}
        title={previousTitle ?? undefined}
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
      </Link>
    </Button>
  ) : null;
  const nextButton = (variant: 'primary' | 'highlight', className?: string) =>
    lesson.nextLessonId ? (
      <Button asChild variant={variant} className={className}>
        <Link
          href={routes.lesson(outline.courseId, lesson.nextLessonId)}
          aria-label={nextTitle ? t('nextLesson', { title: nextTitle }) : undefined}
          title={nextTitle ?? undefined}
        >
          {t('nextLessonButton')}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </Button>
    ) : (
      <Button asChild variant={variant} className={className}>
        <Link href={routes.courseProgress(outline.courseId)}>{t('seeProgress')}</Link>
      </Button>
    );

  return (
    <div className="flex flex-1 flex-col pb-20 lg:pb-0">
      <div className="flex h-14 items-center gap-1 border-b border-border bg-surface px-1.5 md:h-16 md:gap-4 md:px-5">
        <Button asChild variant="ghost" size="icon" className="md:border md:border-border-strong">
          <Link href={routes.courseProgress(outline.courseId)} aria-label={t('backToCourse')}>
            <ArrowLeft aria-hidden="true" className="size-4" />
          </Link>
        </Button>
        <div className="flex min-w-0 flex-1 flex-col leading-snug">
          <p className="truncate text-sm font-semibold">{outline.title}</p>
          <p className="truncate text-[0.8125rem] text-text-muted">
            {t('progressSummary', {
              completed: outline.lessonsCompleted,
              total: outline.lessonsTotal,
            })}
          </p>
        </div>
        <div className="hidden items-center gap-1 lg:flex">
          {focus ? null : (
            <Button
              variant="ghost"
              size="icon"
              aria-expanded={sidebarOpen}
              aria-controls="player-outline"
              aria-label={sidebarOpen ? t('hideOutline') : t('showOutline')}
              title={sidebarOpen ? t('hideOutline') : t('showOutline')}
              onClick={() => {
                setSidebarOpen((open) => !open);
              }}
            >
              <PanelLeft aria-hidden="true" className="size-4.5" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('shortcuts')}
            title={`${t('shortcuts')} (?)`}
            onClick={() => {
              setShortcutsOpen(true);
            }}
          >
            <Keyboard aria-hidden="true" className="size-4.5" />
          </Button>
          <Button
            variant="ghost"
            aria-pressed={focus}
            onClick={() => {
              setFocus((on) => !on);
            }}
          >
            {focus ? (
              <Minimize aria-hidden="true" className="size-4" />
            ) : (
              <Maximize aria-hidden="true" className="size-4" />
            )}
            {focus ? t('exitFocus') : t('focusMode')}
          </Button>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label={t('courseContent')}
          onClick={() => {
            setSheetOpen(true);
          }}
        >
          <Menu aria-hidden="true" className="size-5" />
        </Button>
      </div>

      {outline.courseStatus === 'UNPUBLISHED' ? (
        <p className="bg-accent-soft px-4 py-2 text-center text-sm">{t('unpublished')}</p>
      ) : null}

      <div className="flex flex-1">
        {showSidebar ? (
          <div className="hidden w-72 shrink-0 border-r border-border lg:block">
            <aside id="player-outline" className="sticky top-0 max-h-dvh overflow-y-auto">
              <PlayerOutline key={lesson.id} outline={outline} currentLessonId={lesson.id} />
            </aside>
          </div>
        ) : null}

        <div
          className={cn(
            'flex min-w-0 flex-1 flex-col',
            // Wide screens: the question and notes beside the video. In focus mode, under it.
            !focus && 'xl:grid xl:grid-cols-[minmax(0,1fr)_20rem] xl:grid-rows-[auto_1fr]',
          )}
        >
          <div className="px-4 md:px-8 md:pt-6">
            <div className={column}>
              {/* Edge to edge on phones. */}
              <div className="-mx-4 overflow-hidden md:mx-0 md:rounded-card">
                {hasVideo ? (
                  <LessonVideo
                    lessonId={lesson.id}
                    startAt={startAt}
                    posterUrl={lesson.video?.thumbnailUrl ?? null}
                    videoRef={videoRef}
                    chapters={lesson.chapters}
                    markers={lesson.videoQuestions.map((question) => ({
                      id: question.id,
                      seconds: question.startSeconds,
                      done: question.result !== null,
                      active: videoQuestion?.question.id === question.id,
                      label: t(
                        question.result ? 'videoQuestion.markerAnswered' : 'videoQuestion.marker',
                        { time: clockTime(question.startSeconds) },
                      ),
                      onSelect: () => {
                        showVideoQuestion(question.id);
                      },
                    }))}
                    durationSeconds={lesson.video?.durationSeconds ?? null}
                    overlay={
                      videoQuestion ? (
                        <VideoQuestionOverlay state={videoQuestion} />
                      ) : ended && !endDismissed ? (
                        <LessonEnd
                          courseId={outline.courseId}
                          completed={isCompleted}
                          lessonsCompleted={outline.lessonsCompleted}
                          lessonsTotal={outline.lessonsTotal}
                          nextId={lesson.nextLessonId}
                          nextTitle={nextTitle}
                          quiz={firstQuiz}
                          onStay={() => {
                            setEndDismissed(true);
                          }}
                          onReplay={() => {
                            setEndDismissed(true);
                            seek(0);
                          }}
                          onMarkComplete={() => {
                            completion.mutate(true);
                          }}
                        />
                      ) : null
                    }
                  />
                ) : (
                  <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-stage px-6 text-center text-on-primary">
                    <VideoOff aria-hidden="true" className="size-10" />
                    {t('noVideo')}
                  </div>
                )}
                {/* Phones: under the picture, where there is room to read and tap. */}
                {videoQuestion ? (
                  <div className="border-b border-border bg-surface md:hidden">
                    <VideoQuestion state={videoQuestion} tone="light" />
                  </div>
                ) : null}
              </div>
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 pt-3.5 pb-4 md:pt-6 md:pb-7">
                <div className="min-w-0 flex-1 basis-72">
                  <h1 className="text-[1.375rem] leading-tight font-semibold tracking-[-0.025em] md:text-[1.625rem]">
                    {lesson.title}
                  </h1>
                  <p className="mt-0.5 text-sm text-text-muted">
                    {[
                      position > 0
                        ? t('lessonOf', { current: position, total: allLessons.length })
                        : null,
                      duration > 0 ? shortDuration(duration) : null,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-2 max-lg:hidden">
                  {previousButton}
                  {completeButton('', t('markComplete'))}
                  {nextButton('primary')}
                </div>
              </div>
            </div>
          </div>

          <div
            className={cn(
              'border-y border-border bg-surface',
              !focus && 'xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:border-y-0 xl:border-l',
            )}
          >
            <div
              className={cn(
                !focus && 'xl:sticky xl:top-0 xl:max-h-dvh xl:overflow-y-auto',
                focus && column,
              )}
            >
              <LessonTabs
                lesson={lesson}
                seconds={seconds}
                onSeek={seek}
                tab={tab}
                onTabChange={setTab}
                noteCount={notes.data?.length ?? 0}
                notes={
                  <LessonNotes
                    ref={notesRef}
                    lessonId={lesson.id}
                    hasVideo={hasVideo}
                    currentSeconds={() => videoRef.current?.currentTime ?? 0}
                    onSeek={seek}
                  />
                }
              />
            </div>
          </div>

          <div className="px-4 pb-10 md:px-8">
            <div
              className={cn(
                column,
                'flex flex-col gap-8 pt-6',
                !focus && 'xl:border-t xl:border-border xl:pt-5',
              )}
            >
              {lesson.chapters.length > 0 ? (
                <section aria-labelledby="chapters-title" className="flex flex-col gap-2.5">
                  <h2 id="chapters-title" className="text-[1.0625rem] font-semibold">
                    {t('chaptersTitle')}
                  </h2>
                  <ol>
                    {lesson.chapters.map((chapter, index) => {
                      const time = clockTime(chapter.startSeconds);
                      const active = index === activeChapter;
                      return (
                        <li key={chapter.id}>
                          <button
                            type="button"
                            disabled={!hasVideo}
                            onClick={() => {
                              seek(chapter.startSeconds);
                            }}
                            aria-label={t('chapterAt', { time, title: chapter.title })}
                            aria-current={active ? 'true' : undefined}
                            className={cn(
                              'flex min-h-11 w-full items-center gap-3 rounded-control px-3.5 py-2 text-left text-sm enabled:hover:bg-surface-muted',
                              active && 'bg-surface-muted font-semibold',
                            )}
                          >
                            <span className="min-w-12 shrink-0 font-mono text-[0.8125rem]">
                              {time}
                            </span>
                            {chapter.title}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              ) : null}
              <LessonQuizzes courseId={outline.courseId} quizzes={lesson.quizzes} />
              <ReportDialog
                lessonId={lesson.id}
                positionSeconds={() => videoRef.current?.currentTime ?? 0}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Phones and tablets: complete and next stay at hand. */}
      <nav
        aria-label={t('lessonNav')}
        className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-border bg-surface px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        {previousButton}
        {completeButton('min-w-0 flex-1 px-2', t('completeShort'))}
        {nextButton('highlight', 'min-w-0 flex-1 px-2')}
      </nav>

      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogContent closeLabel={tc('close')} className="max-h-[85dvh] p-0 sm:max-w-lg sm:p-0">
          <DialogTitle className="px-5.5 pt-4 pb-1">{t('courseContent')}</DialogTitle>
          <PlayerOutline
            outline={outline}
            currentLessonId={lesson.id}
            onNavigate={() => {
              setSheetOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>

      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </div>
  );
}
