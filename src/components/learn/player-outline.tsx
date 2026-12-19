'use client';

import type { CourseOutlineDto } from '@/api/enrolments';
import type { ChapterDto } from '@/api/lessons';
import { Link } from '@/i18n/navigation';
import { ProgressBar } from '@/ui/components/progress-bar';
import { cn } from '@/ui/lib/utils';
import { CircleCheck, CircleDashed, ClipboardCheck, PlayCircle, VideoOff } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { splitClock, syllabusTitle } from '@/shared/lib/format';
import { routes } from '@/lib/routes';

type LessonItem = CourseOutlineDto['units'][number]['subunits'][number]['lessons'][number];

function StatusIcon({ lesson }: { lesson: LessonItem }) {
  const t = useTranslations('player.lessonStatus');
  const label = t(lesson.status);
  if (!lesson.hasVideo) {
    return <VideoOff aria-label={label} className="size-5 shrink-0 text-text-muted" />;
  }
  if (lesson.status === 'COMPLETED') {
    return <CircleCheck aria-label={label} className="size-5 shrink-0 text-success" />;
  }
  if (lesson.status === 'IN_PROGRESS') {
    return <PlayCircle aria-label={label} className="size-5 shrink-0 text-primary" />;
  }
  return <CircleDashed aria-label={label} className="size-5 shrink-0 text-text-muted" />;
}

/**
 * Course outline in the player (S-PLY-01, S-PLY-09): units → subunits →
 * lessons with their status, the chapters of the open lesson, and quizzes.
 */
export function PlayerOutline({
  outline,
  currentLessonId,
  chapters,
  onSeek,
  onNavigate,
}: {
  outline: CourseOutlineDto;
  currentLessonId: string;
  /** Chapters of the open lesson, listed under it. */
  chapters: readonly ChapterDto[];
  onSeek: (seconds: number) => void;
  /** Called when a lesson link is followed (closes the sheet on phones). */
  onNavigate?: () => void;
}) {
  const t = useTranslations('player');
  const td = useTranslations('duration');
  const locale = useLocale();

  return (
    <nav aria-label={t('courseContent')} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 px-1">
        <p className="text-sm text-text-muted">
          {t('progressSummary', {
            completed: outline.lessonsCompleted,
            total: outline.lessonsTotal,
          })}
        </p>
        <ProgressBar
          value={outline.progressPercent}
          label={t('progressSummary', {
            completed: outline.lessonsCompleted,
            total: outline.lessonsTotal,
          })}
        />
      </div>

      {outline.units.map((unit) => (
        <section key={unit.id} aria-labelledby={`unit-${unit.id}`} className="flex flex-col gap-1">
          <h2 id={`unit-${unit.id}`} className="px-1 font-semibold">
            {unit.syllabusUnit ? (
              <span className="block text-xs font-normal text-text-muted">
                {unit.syllabusUnit.code} · {syllabusTitle(unit.syllabusUnit, locale)}
              </span>
            ) : null}
            {unit.title}
          </h2>
          {unit.subunits.map((subunit) => (
            <div key={subunit.id} className="flex flex-col">
              <h3 className="px-1 pt-1 text-sm text-text-muted">{subunit.title}</h3>
              <ul className="flex flex-col">
                {subunit.lessons.map((lesson) => {
                  const current = lesson.id === currentLessonId;
                  const clock = lesson.durationSeconds ? splitClock(lesson.durationSeconds) : null;
                  return (
                    <li key={lesson.id}>
                      <Link
                        href={routes.lesson(outline.courseId, lesson.id)}
                        aria-current={current ? 'page' : undefined}
                        onClick={onNavigate}
                        className={cn(
                          'flex min-h-11 items-center gap-3 rounded-control px-2 py-2 transition-colors',
                          current ? 'bg-primary-soft text-primary-hover' : 'hover:bg-surface-muted',
                        )}
                      >
                        <StatusIcon lesson={lesson} />
                        <span className={cn('flex-1 text-sm', current && 'font-semibold')}>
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
                        <ol className="my-1 ml-10 flex flex-col border-l border-border">
                          {chapters.map((chapter) => {
                            const time = td('clock', splitClock(chapter.startSeconds));
                            return (
                              <li key={chapter.id}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSeek(chapter.startSeconds);
                                    onNavigate?.();
                                  }}
                                  aria-label={t('chapterAt', { time, title: chapter.title })}
                                  className="flex min-h-10 w-full items-center gap-2 px-3 text-left text-sm hover:bg-surface-muted"
                                >
                                  <span className="text-xs text-text-muted tabular-nums">
                                    {time}
                                  </span>
                                  <span>{chapter.title}</span>
                                </button>
                              </li>
                            );
                          })}
                        </ol>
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
        <section aria-labelledby="player-quizzes" className="flex flex-col gap-2">
          <h2 id="player-quizzes" className="px-1 font-semibold">
            {t('quizzesTitle')}
          </h2>
          <ul className="flex flex-col gap-1">
            {outline.quizzes.map((quiz) => (
              <li key={quiz.quizId}>
                <Link
                  href={routes.quiz(outline.courseId, quiz.quizId)}
                  onClick={onNavigate}
                  className="flex min-h-11 items-center gap-3 rounded-control px-2 py-2 hover:bg-surface-muted"
                >
                  <ClipboardCheck aria-hidden="true" className="size-5 shrink-0 text-primary" />
                  <span className="flex-1 text-sm">{quiz.title}</span>
                  <span className="text-xs text-text-muted">{t(`quizStatus.${quiz.status}`)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </nav>
  );
}
