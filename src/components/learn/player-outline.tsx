'use client';

import type { CourseOutlineDto } from '@/api/enrolments';
import type { ChapterDto } from '@/api/lessons';
import { Link } from '@/i18n/navigation';
import { ProgressBar } from '@/ui/components/progress-bar';
import { cn } from '@/ui/lib/utils';
import { CircleCheck, CircleDashed, ClipboardCheck, PlayCircle, VideoOff } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { splitClock, syllabusTitle } from '@/shared/lib/format';
import { activeChapterIndex, chapterEnd, clockTime, outlineLessons } from '@/lib/player';
import { routes } from '@/lib/routes';

type LessonItem = CourseOutlineDto['units'][number]['subunits'][number]['lessons'][number];

function StatusIcon({ lesson, current }: { lesson: LessonItem; current: boolean }) {
  const t = useTranslations('player.lessonStatus');
  const label = t(lesson.status);
  if (!lesson.hasVideo) {
    return <VideoOff aria-label={label} className="size-[1.125rem] shrink-0 text-text-muted" />;
  }
  if (lesson.status === 'COMPLETED') {
    return <CircleCheck aria-label={label} className="size-[1.125rem] shrink-0 text-success" />;
  }
  if (current || lesson.status === 'IN_PROGRESS') {
    return <PlayCircle aria-label={label} className="size-[1.125rem] shrink-0 text-primary" />;
  }
  return (
    <CircleDashed aria-label={label} className="size-[1.125rem] shrink-0 text-text-muted/70" />
  );
}

const QUIZ_TONE = {
  NOT_ATTEMPTED: 'bg-surface-muted text-text-muted',
  IN_PROGRESS: 'bg-primary-soft text-primary-hover',
  PASSED: 'bg-success-soft text-success font-semibold',
  FAILED: 'bg-warning-soft text-warning',
} as const;

/** "1 h 17 min" or "25 min". */
export function useShortDuration() {
  const td = useTranslations('duration');
  return (seconds: number) => {
    const minutes = Math.round(seconds / 60);
    const hours = Math.floor(minutes / 60);
    if (hours === 0) return td('minutes', { minutes: Math.max(1, minutes) });
    return minutes % 60 === 0
      ? td('hours', { hours })
      : td('hoursMinutes', { hours, minutes: minutes % 60 });
  };
}

/**
 * Course outline in the player (S-PLY-01, S-PLY-09): units → subunits →
 * lessons with their status, the chapters of the open lesson with where the
 * video is now, and quizzes.
 */
export function PlayerOutline({
  outline,
  currentLessonId,
  chapters,
  seconds,
  duration,
  onSeek,
  onNavigate,
}: {
  outline: CourseOutlineDto;
  currentLessonId: string;
  /** Chapters of the open lesson, listed under it. */
  chapters: readonly ChapterDto[];
  /** Where the open lesson's video is now. */
  seconds: number;
  /** The open lesson's length (0 without a video). */
  duration: number;
  onSeek: (seconds: number) => void;
  /** Called when a lesson link is followed (closes the sheet on phones). */
  onNavigate?: () => void;
}) {
  const t = useTranslations('player');
  const td = useTranslations('duration');
  const tq = useTranslations('player.quizStatus');
  const locale = useLocale();
  const shortDuration = useShortDuration();
  const summary = t('progressSummary', {
    completed: outline.lessonsCompleted,
    total: outline.lessonsTotal,
  });
  const secondsLeft = outlineLessons(outline)
    .filter((lesson) => lesson.status !== 'COMPLETED')
    .reduce((sum, lesson) => sum + (lesson.durationSeconds ?? 0), 0);
  const active = activeChapterIndex(chapters, seconds);

  return (
    <nav aria-label={t('courseContent')} className="flex flex-col">
      <div className="flex flex-col gap-2 border-b border-border px-4 pt-4 pb-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-semibold">{t('courseContent')}</h2>
          <span className="text-xs text-text-muted tabular-nums">{outline.progressPercent}%</span>
        </div>
        <ProgressBar
          value={outline.progressPercent}
          label={summary}
          className="h-1.5 bg-surface-muted [&>div]:bg-success"
        />
        <p className="text-xs text-text-muted">
          {summary}
          {secondsLeft > 0 ? ` · ${t('timeLeft', { time: shortDuration(secondsLeft) })}` : ''}
        </p>
      </div>

      <div className="flex flex-col px-2 pt-1.5 pb-4">
        {outline.units.map((unit) => (
          <section key={unit.id} aria-labelledby={`unit-${unit.id}`} className="flex flex-col">
            <h3 id={`unit-${unit.id}`} className="px-2.5 pt-3.5 pb-1">
              {unit.syllabusUnit ? (
                <span className="block text-[0.6875rem] font-semibold tracking-wider text-text-muted uppercase">
                  {t('unitLabel', {
                    code: unit.syllabusUnit.code,
                    name: syllabusTitle(unit.syllabusUnit, locale),
                  })}
                </span>
              ) : null}
              <span className="block font-semibold">{unit.title}</span>
            </h3>
            {unit.subunits.map((subunit) => (
              <div key={subunit.id} className="flex flex-col">
                <h4 className="px-2.5 pt-1.5 pb-0.5 text-xs text-text-muted">{subunit.title}</h4>
                <ul className="flex flex-col">
                  {subunit.lessons.map((lesson) => {
                    const current = lesson.id === currentLessonId;
                    const clock = lesson.durationSeconds
                      ? splitClock(lesson.durationSeconds)
                      : null;
                    return (
                      <li key={lesson.id}>
                        <Link
                          href={routes.lesson(outline.courseId, lesson.id)}
                          aria-current={current ? 'page' : undefined}
                          onClick={onNavigate}
                          className={cn(
                            'flex min-h-11 items-center gap-2.5 rounded-control px-2.5 py-2 transition-colors duration-150',
                            current
                              ? 'bg-primary-soft text-primary-hover'
                              : 'hover:bg-surface-muted',
                          )}
                        >
                          <StatusIcon lesson={lesson} current={current} />
                          <span
                            className={cn(
                              'flex-1 text-sm leading-snug',
                              current && 'font-semibold',
                            )}
                          >
                            {lesson.title}
                            {current ? <span className="sr-only"> ({t('current')})</span> : null}
                          </span>
                          {clock ? (
                            <span className="text-xs text-text-muted tabular-nums">
                              {td('clock', clock)}
                            </span>
                          ) : null}
                        </Link>
                        {current && chapters.length > 0 ? (
                          <div className="my-1 ml-[1.1rem] border-l-2 border-primary-soft py-1 pl-4">
                            {duration > 0 ? (
                              <p className="pb-1 text-xs font-medium text-primary">
                                {t('watching', {
                                  time: clockTime(seconds),
                                  duration: clockTime(duration),
                                })}
                              </p>
                            ) : null}
                            <ol className="flex flex-col">
                              {chapters.map((chapter, index) => {
                                const time = clockTime(chapter.startSeconds);
                                const isActive = index === active;
                                const done =
                                  !isActive &&
                                  seconds >= chapterEnd(chapters, index, duration) &&
                                  duration > 0;
                                return (
                                  <li key={chapter.id}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onSeek(chapter.startSeconds);
                                        onNavigate?.();
                                      }}
                                      aria-label={t('chapterAt', { time, title: chapter.title })}
                                      aria-current={isActive ? 'true' : undefined}
                                      className={cn(
                                        'relative -ml-[1.4rem] flex min-h-9 w-[calc(100%+1.4rem)] items-center gap-2.5 rounded-control pr-2 pl-[1.4rem] text-left text-[0.8125rem] transition-colors hover:bg-surface-muted',
                                        isActive && 'font-semibold text-primary-hover',
                                      )}
                                    >
                                      <span
                                        aria-hidden="true"
                                        className={cn(
                                          'absolute top-1/2 left-[-0.3rem] size-2.5 -translate-y-1/2 rounded-full border-2',
                                          isActive
                                            ? 'border-primary bg-primary shadow-[0_0_0_3px_var(--color-primary-soft)]'
                                            : done
                                              ? 'border-primary bg-primary'
                                              : 'border-border-strong bg-surface',
                                        )}
                                      />
                                      <span className="w-10 shrink-0 text-xs font-normal text-text-muted tabular-nums">
                                        {time}
                                      </span>
                                      <span>{chapter.title}</span>
                                    </button>
                                  </li>
                                );
                              })}
                            </ol>
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>
        ))}

        {outline.quizzes.length > 0 ? (
          <section aria-labelledby="player-quizzes" className="flex flex-col">
            <h3
              id="player-quizzes"
              className="px-2.5 pt-5 pb-1 text-[0.6875rem] font-semibold tracking-wider text-text-muted uppercase"
            >
              {t('quizzesTitle')}
            </h3>
            <ul className="flex flex-col">
              {outline.quizzes.map((quiz) => (
                <li key={quiz.quizId}>
                  <Link
                    href={routes.quiz(outline.courseId, quiz.quizId)}
                    onClick={onNavigate}
                    className="flex min-h-11 items-center gap-2.5 rounded-control px-2.5 py-2 transition-colors duration-150 hover:bg-surface-muted"
                  >
                    <ClipboardCheck
                      aria-hidden="true"
                      className="size-[1.125rem] shrink-0 text-primary"
                    />
                    <span className="flex-1 text-sm leading-snug">{quiz.title}</span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-px text-[0.6875rem] whitespace-nowrap',
                        QUIZ_TONE[quiz.status],
                      )}
                    >
                      {tq(quiz.status)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </nav>
  );
}
