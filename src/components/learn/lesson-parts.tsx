'use client';

import type { ChapterDto, LessonDetailDto } from '@/api/lessons';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/ui/components/dialog';
import { ProgressRing } from '@/ui/components/progress-ring';
import { cn } from '@/ui/lib/utils';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  ClipboardCheck,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { activeChapterIndex, chapterEnd, clockTime } from '@/lib/player';
import { routes } from '@/lib/routes';

const card = 'rounded-card border border-border bg-surface';

/** One card per chapter under the video: where it starts, how much is watched, jump to it. */
export function ChapterStrip({
  chapters,
  questions,
  seconds,
  duration,
  onSeek,
}: {
  chapters: readonly ChapterDto[];
  questions: LessonDetailDto['pastPaperQuestions'];
  seconds: number;
  duration: number;
  onSeek: (seconds: number) => void;
}) {
  const t = useTranslations('player');
  const active = activeChapterIndex(chapters, seconds);
  const questionStarts = new Set(questions.map((question) => question.chapterStartSeconds));
  return (
    <section aria-labelledby="lesson-chapters" className="flex flex-col gap-2.5">
      <h2 id="lesson-chapters" className="text-sm font-semibold lg:sr-only">
        {t('chaptersTitle')}{' '}
        <span className="font-normal text-text-muted">· {chapters.length}</span>
      </h2>
      <ol className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {chapters.map((chapter, index) => {
          const end = chapterEnd(chapters, index, duration);
          const isActive = index === active;
          const done = !isActive && end > chapter.startSeconds && seconds >= end;
          const fraction =
            end > chapter.startSeconds
              ? Math.min(
                  1,
                  Math.max(0, (seconds - chapter.startSeconds) / (end - chapter.startSeconds)),
                )
              : 0;
          const time = clockTime(chapter.startSeconds);
          return (
            <li key={chapter.id} className="flex min-w-[12.5rem] flex-1">
              <button
                type="button"
                onClick={() => {
                  onSeek(chapter.startSeconds);
                }}
                aria-label={t('chapterAt', { time, title: chapter.title })}
                aria-current={isActive ? 'true' : undefined}
                className={cn(
                  'flex w-full min-w-0 flex-col gap-1.5 rounded-card border bg-surface px-3.5 pt-2.5 pb-3 text-left transition-[border-color,box-shadow] duration-150 ease-calm hover:border-border-strong',
                  isActive
                    ? 'border-primary shadow-[0_0_0_3px_var(--color-primary-soft)] hover:border-primary'
                    : 'border-border',
                )}
              >
                <span
                  className={cn(
                    'flex items-center gap-1.5 text-xs tabular-nums',
                    isActive ? 'font-semibold text-primary' : 'font-medium text-text-muted',
                  )}
                >
                  {done ? (
                    <CircleCheck aria-hidden="true" className="size-3.5 text-success" />
                  ) : (
                    <Play aria-hidden="true" className="size-3" />
                  )}
                  {time}
                  {isActive ? ` · ${t('chapterNow')}` : ''}
                  {questionStarts.has(chapter.startSeconds) ? (
                    <span className="ml-auto rounded-sm bg-accent-soft px-1.5 text-[0.6875rem] font-bold tracking-wide text-accent-dark uppercase">
                      {t('pastPaperTag')}
                    </span>
                  ) : null}
                </span>
                <span
                  className={cn('truncate text-sm', isActive ? 'font-semibold' : 'font-medium')}
                >
                  {chapter.title}
                </span>
                <span
                  aria-hidden="true"
                  className="h-1 overflow-hidden rounded-full bg-surface-muted"
                >
                  <span
                    className={cn('block h-full rounded-full', done ? 'bg-success' : 'bg-primary')}
                    style={{ width: `${String((done ? 1 : fraction) * 100)}%` }}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** How much of this lesson is watched, and how it gets completed. */
export function ThisLessonCard({
  watched,
  duration,
  completed,
}: {
  watched: number;
  duration: number;
  completed: boolean;
}) {
  const t = useTranslations('player');
  const percent = completed
    ? 100
    : duration > 0
      ? (Math.min(watched, duration) / duration) * 100
      : 0;
  return (
    <section className={cn(card, 'flex items-center gap-4 px-4 py-4')}>
      <ProgressRing value={percent} label={t('thisLesson')} size={56}>
        {completed ? (
          <Check aria-hidden="true" className="size-5 text-success" />
        ) : (
          <span className="text-xs font-semibold tabular-nums">{Math.round(percent)}%</span>
        )}
      </ProgressRing>
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 className="text-sm font-semibold">{t('thisLesson')}</h2>
        <p className="text-[0.8125rem] leading-snug text-text-muted">
          {completed
            ? t('completedNote')
            : `${t('watchedOf', { time: clockTime(watched), duration: clockTime(duration) })} ${t('autoComplete')}`}
        </p>
      </div>
    </section>
  );
}

/** The quizzes attached to this lesson. */
export function CheckYourselfCard({
  courseId,
  quizzes,
}: {
  courseId: string;
  quizzes: LessonDetailDto['quizzes'];
}) {
  const t = useTranslations('player');
  if (quizzes.length === 0) return null;
  return (
    <section className={cn(card, 'flex flex-col gap-3 px-4 py-4')}>
      <h2 className="flex items-center gap-2.5 text-sm font-semibold">
        <span className="flex size-8 items-center justify-center rounded-control bg-accent-soft text-accent-dark">
          <ClipboardCheck aria-hidden="true" className="size-4" />
        </span>
        {t('checkYourself')}
      </h2>
      <ul className="flex flex-col gap-3">
        {quizzes.map((quiz) => (
          <li key={quiz.id} className="flex flex-col gap-2">
            <div className="flex flex-col">
              <span className="text-sm leading-snug">{quiz.title}</span>
              <span className="text-xs text-text-muted">
                {t('quizQuestions', { count: quiz.questionCount })}
                {quiz.isRequired ? ` · ${t('quizRequired')}` : ''}
              </span>
            </div>
            <Button asChild variant="outline" size="sm" className="self-start">
              <Link href={routes.quiz(courseId, quiz.id)}>{t('startQuiz')}</Link>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The next lesson, with Previous and Next. */
export function UpNextCard({
  courseId,
  previousId,
  previousTitle,
  nextId,
  nextTitle,
  nextDuration,
  className,
}: {
  courseId: string;
  previousId: string | null | undefined;
  previousTitle: string | null;
  nextId: string | null | undefined;
  nextTitle: string | null;
  nextDuration: number | null;
  className?: string;
}) {
  const t = useTranslations('player');
  return (
    <nav
      aria-label={t('lessonNav')}
      className={cn(card, 'flex flex-col gap-3 px-4 py-4', className)}
    >
      <h2 className="text-xs font-semibold tracking-wider text-text-muted uppercase">
        {t('upNext')}
      </h2>
      {nextId && nextTitle ? (
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-[4.5rem] shrink-0 items-center justify-center rounded-control bg-stage text-white">
            <Play aria-hidden="true" className="size-4" fill="currentColor" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="line-clamp-2 text-sm leading-snug font-semibold">{nextTitle}</span>
            {nextDuration ? (
              <span className="text-xs text-text-muted">
                {t('metaMinutes', { minutes: Math.max(1, Math.round(nextDuration / 60)) })}
              </span>
            ) : null}
          </span>
        </div>
      ) : (
        <p className="text-sm text-text-muted">{t('lastLesson')}</p>
      )}
      <div className="flex items-center gap-2">
        {previousId ? (
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link
              href={routes.lesson(courseId, previousId)}
              aria-label={previousTitle ? t('previousLesson', { title: previousTitle }) : undefined}
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
              {t('previous')}
            </Link>
          </Button>
        ) : null}
        <span className="flex-1" />
        {nextId ? (
          <Button asChild size="sm" className="bg-text hover:bg-text/90">
            <Link
              href={routes.lesson(courseId, nextId)}
              aria-label={nextTitle ? t('nextLesson', { title: nextTitle }) : undefined}
            >
              {t('nextLessonButton')}
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        ) : null}
      </div>
    </nav>
  );
}

function Key({ children }: { children: string }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-b-2 border-border-strong bg-surface px-1.5 font-sans text-xs font-medium text-text">
      {children}
    </kbd>
  );
}

const SHORTCUTS = [
  ['play', ['Space', 'K']],
  ['skip', ['J', 'L']],
  ['seek', ['←', '→']],
  ['volume', ['↑', '↓']],
  ['mute', ['M']],
  ['fullscreen', ['F']],
  ['note', ['N']],
  ['help', ['?']],
] as const;

/** The list of keyboard shortcuts (the player had them; now students can find them). */
export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations('player');
  const tc = useTranslations('common');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={tc('close')} className="sm:max-w-md">
        <DialogTitle className="pr-10">{t('shortcuts')}</DialogTitle>
        <DialogDescription className="mt-1">{t('shortcutsHint')}</DialogDescription>
        <dl className="mt-4 flex flex-col divide-y divide-border">
          {SHORTCUTS.map(([name, keys]) => (
            <div key={name} className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-sm">{t(`shortcut.${name}`)}</dt>
              <dd className="flex gap-1">
                {keys.map((key) => (
                  <Key key={key}>{key}</Key>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}

const COUNTDOWN_SECONDS = 5;

/**
 * Shown over the video when it ends: whether the lesson is saved as complete,
 * the next lesson after a short countdown, or the quiz first.
 */
export function LessonEnd({
  courseId,
  completed,
  lessonsCompleted,
  lessonsTotal,
  nextId,
  nextTitle,
  quiz,
  onStay,
  onReplay,
  onMarkComplete,
}: {
  courseId: string;
  completed: boolean;
  lessonsCompleted: number;
  lessonsTotal: number;
  nextId: string | null | undefined;
  nextTitle: string | null;
  quiz: LessonDetailDto['quizzes'][number] | null;
  onStay: () => void;
  onReplay: () => void;
  onMarkComplete: () => void;
}) {
  const t = useTranslations('player');
  const router = useRouter();
  const [left, setLeft] = useState(COUNTDOWN_SECONDS);
  const nextHref = nextId ? routes.lesson(courseId, nextId) : null;

  useEffect(() => {
    if (!nextHref) return;
    const timer = window.setInterval(() => {
      setLeft((value) => Math.max(0, value - 1));
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [nextHref]);

  useEffect(() => {
    if (nextHref && left === 0) router.push(nextHref);
  }, [left, nextHref, router]);

  const radius = 19;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-stage/85 p-4 text-white backdrop-blur-[2px]">
      <div className="flex w-full max-w-lg flex-col items-center gap-2 text-center md:gap-3">
        <span
          className={cn(
            'hidden size-14 items-center justify-center rounded-full sm:flex',
            completed ? 'bg-success' : 'bg-white/15',
          )}
        >
          <Check aria-hidden="true" className="size-7" strokeWidth={3} />
        </span>
        <h2 className="text-lg font-semibold text-white md:text-2xl">
          {nextHref || !completed
            ? completed
              ? t('end.completeTitle')
              : t('end.endTitle')
            : t('end.courseEndTitle')}
        </h2>
        <p className="text-sm text-white/75 md:text-[0.9375rem]">
          {completed
            ? t('end.savedText', { completed: lessonsCompleted, total: lessonsTotal })
            : t('end.notSavedText')}
        </p>
        {!completed ? (
          <Button size="sm" variant="secondary" onClick={onMarkComplete}>
            <CircleCheck aria-hidden="true" className="size-4" />
            {t('markComplete')}
          </Button>
        ) : null}

        {nextHref && nextTitle ? (
          <div className="mt-1 flex w-full items-center gap-3 rounded-card border border-white/15 bg-white/[0.08] px-3 py-3 text-left md:px-4">
            <span className="relative hidden size-11 shrink-0 sm:block" aria-hidden="true">
              <svg viewBox="0 0 44 44" className="size-11 -rotate-90">
                <circle
                  cx="22"
                  cy="22"
                  r={radius}
                  fill="none"
                  stroke="rgb(255 255 255 / 0.2)"
                  strokeWidth="3"
                />
                <circle
                  cx="22"
                  cy="22"
                  r={radius}
                  fill="none"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (left / COUNTDOWN_SECONDS)}
                  className="transition-[stroke-dashoffset] duration-1000 ease-linear"
                />
              </svg>
              <b className="absolute inset-0 flex items-center justify-center text-sm tabular-nums">
                {left}
              </b>
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span aria-live="polite" className="text-xs text-white/65">
                {t('end.upNextIn', { seconds: left })}
              </span>
              <span className="truncate text-sm font-semibold md:text-[0.9375rem]">
                {nextTitle}
              </span>
            </span>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="border-white bg-white text-text hover:bg-white/90"
            >
              <Link href={nextHref}>
                <Play aria-hidden="true" className="size-4" fill="currentColor" />
                {t('end.playNow')}
              </Link>
            </Button>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm font-semibold">
          {nextHref ? (
            <button type="button" onClick={onStay} className="min-h-9 hover:underline">
              {t('end.stay')}
            </button>
          ) : (
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex min-h-9 items-center gap-1.5 hover:underline"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              {t('end.watchAgain')}
            </button>
          )}
          {quiz ? (
            <Link
              href={routes.quiz(courseId, quiz.id)}
              className="min-h-9 content-center text-[#f4d27a] hover:underline"
            >
              {t('end.checkFirst', { count: quiz.questionCount })}
            </Link>
          ) : null}
          {!nextHref ? (
            <Link href={routes.myCourses} className="min-h-9 content-center hover:underline">
              {t('backToCourses')}
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
