'use client';

import { isApiError } from '@/api/core';
import type { CourseOutlineDto } from '@/api/enrolments';
import type { LessonDetailDto, LessonProgressDto } from '@/api/lessons';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Dialog, DialogContent, DialogTitle } from '@/ui/components/dialog';
import { ProgressBar } from '@/ui/components/progress-bar';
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
  Keyboard,
  ListTree,
  Maximize2,
  NotebookPen,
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
import { LessonNotes, useLessonNotes, type LessonNotesHandle } from './lesson-notes';
import {
  ChapterStrip,
  CheckYourselfCard,
  LessonEnd,
  ShortcutsDialog,
  ThisLessonCard,
  UpNextCard,
} from './lesson-parts';
import { LessonTabs, lessonShowsQuestion } from './lesson-tabs';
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
  const labels = lesson.syllabusLabels.map((label) => syllabusTitle(label, locale));
  const allLessons = outlineLessons(outline);
  const position = allLessons.findIndex((item) => item.id === lesson.id) + 1;
  const findLesson = (id: string | null | undefined) =>
    id ? (allLessons.find((item) => item.id === id) ?? null) : null;
  const previousTitle = findLesson(lesson.previousLessonId)?.title ?? null;
  const nextLesson = findLesson(lesson.nextLessonId);
  const nextTitle = nextLesson?.title ?? null;
  const showSidebar = sidebarOpen && !focus;
  const fileCount = lesson.attachments.length + (lesson.questionDocument ? 1 : 0);
  const watched = Math.max(seconds, lesson.progress.furthestPositionSeconds);
  const firstQuiz = lesson.quizzes[0] ?? null;

  const outlinePanel = (onNavigate?: () => void) => (
    <PlayerOutline
      outline={outline}
      currentLessonId={lesson.id}
      chapters={lesson.chapters}
      seconds={seconds}
      duration={duration}
      onSeek={(to) => {
        onNavigate?.();
        seek(to);
      }}
      onNavigate={onNavigate}
    />
  );

  const meta = [
    duration > 0 ? t('metaMinutes', { minutes: Math.max(1, Math.round(duration / 60)) }) : null,
    lesson.chapters.length > 0 ? t('metaChapters', { count: lesson.chapters.length }) : null,
    lesson.pastPaperQuestions.length > 0
      ? t('metaQuestions', { count: lesson.pastPaperQuestions.length })
      : null,
    fileCount > 0 ? t('metaFiles', { count: fileCount }) : null,
  ].filter((item) => item !== null);

  return (
    <div className="flex flex-1 flex-col pb-20 lg:pb-0">
      {/* Top bar */}
      <div className="flex h-14 items-center gap-1 border-b border-border bg-surface px-1.5 md:gap-3 md:px-4">
        <Button asChild variant="ghost" size="sm">
          <Link href={routes.myCourses} aria-label={t('backToCourses')}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            <span className="hidden sm:inline">{t('backToCourses')}</span>
          </Link>
        </Button>
        <span aria-hidden="true" className="hidden h-6 w-px bg-border md:block" />
        <div className="flex min-w-0 flex-1 flex-col leading-tight md:flex-row md:items-baseline md:gap-2.5">
          <p className="truncate text-sm font-semibold md:text-[0.9375rem]">{outline.title}</p>
          {position > 0 ? (
            <p className="shrink-0 text-xs text-text-muted md:text-[0.8125rem]">
              {t('lessonOf', { current: position, total: allLessons.length })}
            </p>
          ) : null}
        </div>
        <div className="hidden items-center gap-2.5 text-[0.8125rem] whitespace-nowrap text-text-muted xl:flex">
          {t('doneOf', { completed: outline.lessonsCompleted, total: outline.lessonsTotal })}
          <ProgressBar
            value={outline.progressPercent}
            label={t('progressSummary', {
              completed: outline.lessonsCompleted,
              total: outline.lessonsTotal,
            })}
            className="h-1.5 w-24 bg-surface-muted [&>div]:bg-success"
          />
        </div>
        <div className="hidden items-center gap-1 lg:flex">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('shortcuts')}
            title={`${t('shortcuts')} (?)`}
            onClick={() => {
              setShortcutsOpen(true);
            }}
          >
            <Keyboard aria-hidden="true" className="size-4" />
          </Button>
          <Button
            variant={focus ? 'secondary' : 'ghost'}
            size="sm"
            aria-pressed={focus}
            onClick={() => {
              setFocus((on) => !on);
            }}
          >
            <Maximize2 aria-hidden="true" className="size-4" />
            {focus ? t('exitFocus') : t('focusMode')}
          </Button>
          {focus ? null : (
            <Button
              variant="ghost"
              size="sm"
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
          )}
        </div>
        <Button
          variant="outline"
          size="icon"
          className="lg:hidden"
          aria-label={t('courseContent')}
          onClick={() => {
            setSheetOpen(true);
          }}
        >
          <ListTree aria-hidden="true" className="size-4" />
        </Button>
      </div>

      {outline.courseStatus === 'UNPUBLISHED' ? (
        <p className="bg-warning-soft px-4 py-2 text-center text-sm">{t('unpublished')}</p>
      ) : null}

      <div className="flex flex-1">
        {showSidebar ? (
          <div className="hidden w-80 shrink-0 border-r border-border bg-surface lg:block">
            <aside id="player-outline" className="sticky top-0 max-h-dvh overflow-y-auto">
              {outlinePanel()}
            </aside>
          </div>
        ) : null}

        <div className="flex w-full min-w-0 flex-col">
          <div
            className={cn(
              'mx-auto flex w-full flex-col gap-5 px-4 pb-10 md:px-6 md:pt-6',
              // The video fills this column, so the column's width sets the video's
              // height: never more than the screen minus room for the title and chapters.
              showSidebar
                ? 'md:max-w-[max(46rem,min(1180px,calc((100dvh-17rem)*16/9+3rem)))]'
                : 'md:max-w-[max(46rem,min(1220px,calc((100dvh-17rem)*16/9+3rem)))]',
            )}
          >
            {/* On the page, not on a dark stage; edge to edge on phones. */}
            <div className="-mx-4 overflow-hidden bg-stage md:mx-0 md:rounded-card md:shadow-raised">
              {hasVideo ? (
                <LessonVideo
                  lessonId={lesson.id}
                  startAt={startAt}
                  posterUrl={lesson.video?.thumbnailUrl ?? null}
                  videoRef={videoRef}
                  chapters={lesson.chapters}
                  durationSeconds={lesson.video?.durationSeconds ?? null}
                  overlay={
                    ended && !endDismissed ? (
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
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-surface-muted px-6 text-center text-text-muted">
                  <VideoOff aria-hidden="true" className="size-10" />
                  {t('noVideo')}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-xs text-text-muted md:text-sm">
                  {labels.length > 0
                    ? labels.join(' › ')
                    : `${lesson.unit.title} › ${lesson.subunit.title}`}
                </p>
                <h1 className="text-xl leading-snug font-semibold tracking-tight md:text-[1.625rem]">
                  {lesson.title}
                </h1>
                {meta.length > 0 ? (
                  <p className="flex flex-wrap gap-x-3.5 text-[0.8125rem] text-text-muted">
                    {meta.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-2 lg:pt-5">
                <Button variant="outline" className="max-lg:hidden" onClick={openNote}>
                  <NotebookPen aria-hidden="true" className="size-4" />
                  {t('addNote')}
                </Button>
                <Button
                  variant={isCompleted ? 'secondary' : 'primary'}
                  aria-pressed={isCompleted}
                  disabled={completion.isPending}
                  onClick={() => {
                    completion.mutate(!isCompleted);
                  }}
                  title={isCompleted ? t('markIncomplete') : undefined}
                  className={cn(
                    'max-lg:flex-1',
                    isCompleted && 'bg-success-soft text-success hover:bg-success-soft/70',
                  )}
                >
                  {isCompleted ? (
                    <CircleCheck aria-hidden="true" className="size-5" />
                  ) : (
                    <Circle aria-hidden="true" className="size-5" />
                  )}
                  {isCompleted ? t('completed') : t('markComplete')}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="lg:hidden"
                  aria-label={t('addNote')}
                  onClick={openNote}
                >
                  <NotebookPen aria-hidden="true" className="size-4" />
                </Button>
                <ReportDialog
                  lessonId={lesson.id}
                  positionSeconds={() => videoRef.current?.currentTime ?? 0}
                  compact
                />
              </div>
            </div>

            {lesson.chapters.length > 0 ? (
              <ChapterStrip
                chapters={lesson.chapters}
                questions={lesson.pastPaperQuestions}
                seconds={seconds}
                duration={duration}
                onSeek={seek}
              />
            ) : null}

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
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
              <div className="flex flex-col gap-3.5 lg:sticky lg:top-4">
                {focus ? (
                  <section className="flex flex-col gap-1 rounded-card border border-accent/30 bg-accent-soft px-4 py-3.5">
                    <h2 className="text-sm font-semibold text-accent-dark">{t('focusOnTitle')}</h2>
                    <p className="text-[0.8125rem] leading-snug">{t('focusOnText')}</p>
                  </section>
                ) : null}
                {hasVideo && duration > 0 ? (
                  <ThisLessonCard watched={watched} duration={duration} completed={isCompleted} />
                ) : null}
                <CheckYourselfCard courseId={outline.courseId} quizzes={lesson.quizzes} />
                <UpNextCard
                  className="max-lg:hidden"
                  courseId={outline.courseId}
                  previousId={lesson.previousLessonId}
                  previousTitle={previousTitle}
                  nextId={lesson.nextLessonId}
                  nextTitle={nextTitle}
                  nextDuration={nextLesson?.durationSeconds ?? null}
                />
                <button
                  type="button"
                  onClick={() => {
                    setShortcutsOpen(true);
                  }}
                  className="hidden items-center gap-2 self-start rounded-control px-1 py-0.5 text-[0.8125rem] text-text-muted hover:text-text lg:inline-flex"
                >
                  <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-b-2 border-border-strong bg-surface px-1.5 font-sans text-xs font-medium text-text">
                    ?
                  </kbd>
                  {t('shortcuts')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Phones and tablets: previous and next stay at hand. */}
      <nav
        aria-label={t('lessonNav')}
        className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2.5 border-t border-border bg-surface px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-6px_18px_rgb(11_18_32/0.06)] lg:hidden"
      >
        {lesson.previousLessonId ? (
          <Button asChild variant="outline" size="icon">
            <Link
              href={routes.lesson(outline.courseId, lesson.previousLessonId)}
              aria-label={
                previousTitle ? t('previousLesson', { title: previousTitle }) : t('previous')
              }
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
            </Link>
          </Button>
        ) : null}
        {lesson.nextLessonId ? (
          <Button asChild className="min-w-0 flex-1 bg-text hover:bg-text/90">
            <Link
              href={routes.lesson(outline.courseId, lesson.nextLessonId)}
              aria-label={nextTitle ? t('nextLesson', { title: nextTitle }) : undefined}
            >
              <span className="truncate">
                {nextTitle ? t('nextShort', { title: nextTitle }) : t('next')}
              </span>
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        ) : (
          <Button asChild variant="outline" className="flex-1">
            <Link href={routes.myCourses}>{t('backToCourses')}</Link>
          </Button>
        )}
      </nav>

      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogContent
          closeLabel={tc('close')}
          className={cn('max-h-[85dvh] p-0 pt-1', 'sm:max-w-lg')}
        >
          <DialogTitle className="sr-only">{t('courseContent')}</DialogTitle>
          {outlinePanel(() => {
            setSheetOpen(false);
          })}
        </DialogContent>
      </Dialog>

      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </div>
  );
}
