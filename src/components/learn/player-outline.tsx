'use client';

import type { CourseOutlineDto } from '@/api/enrolments';
import { Link } from '@/i18n/navigation';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/ui/components/accordion';
import { cn } from '@/ui/lib/utils';
import { Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { StatusMark } from '@/components/common/status-mark';
import { routes } from '@/lib/routes';

type LessonItem = CourseOutlineDto['units'][number]['subunits'][number]['lessons'][number];
type QuizItem = CourseOutlineDto['quizzes'][number];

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

const rowClass =
  'flex min-h-14 items-center gap-3 rounded-control px-3 py-2 focus-visible:-outline-offset-2';

/**
 * Course outline in the player (S-PLY-01, S-PLY-09): units with their lessons
 * and quizzes, each with its state. The open lesson is the yellow one.
 */
export function PlayerOutline({
  outline,
  currentLessonId,
  onNavigate,
}: {
  outline: CourseOutlineDto;
  currentLessonId: string;
  /** Called when a lesson link is followed (closes the sheet on phones). */
  onNavigate?: () => void;
}) {
  const t = useTranslations('player');
  const tq = useTranslations('player.quizStatus');
  const shortDuration = useShortDuration();
  const units = outline.units.map((unit) => ({
    unit,
    lessons: unit.subunits.flatMap((subunit) => subunit.lessons),
  }));
  const openUnit = units.find(({ lessons }) =>
    lessons.some((lesson) => lesson.id === currentLessonId),
  )?.unit.id;
  // Quizzes of a lesson sit in its unit, after the lessons; the rest at the end.
  const lessonIds = new Set(units.flatMap(({ lessons }) => lessons.map((lesson) => lesson.id)));
  const courseQuizzes = outline.quizzes.filter(
    (quiz) => !quiz.lessonId || !lessonIds.has(quiz.lessonId),
  );

  const lessonRow = (lesson: LessonItem) => {
    const current = lesson.id === currentLessonId;
    return (
      <li key={lesson.id}>
        <Link
          href={routes.lesson(outline.courseId, lesson.id)}
          aria-current={current ? 'page' : undefined}
          onClick={onNavigate}
          className={cn(rowClass, current ? 'bg-highlight' : 'hover:bg-surface-muted')}
        >
          {current ? (
            <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center">
              <Play className="size-3.5" fill="currentColor" />
            </span>
          ) : (
            <StatusMark
              state={
                lesson.status === 'COMPLETED'
                  ? 'done'
                  : lesson.status === 'IN_PROGRESS'
                    ? 'part'
                    : 'todo'
              }
            />
          )}
          <span className="flex min-w-0 flex-1 flex-col text-sm leading-snug">
            <span className={cn(current && 'font-semibold')}>
              {lesson.title}
              <span className="sr-only">
                , {current ? t('current') : t(`lessonStatus.${lesson.status}`)}
              </span>
            </span>
            {!lesson.hasVideo ? (
              <span className="text-text-muted">{t('videoSoon')}</span>
            ) : lesson.durationSeconds ? (
              <span className={cn(!current && 'text-text-muted')}>
                {shortDuration(lesson.durationSeconds)}
              </span>
            ) : null}
          </span>
        </Link>
      </li>
    );
  };

  const quizRow = (quiz: QuizItem) => (
    <li key={quiz.quizId}>
      <Link
        href={routes.quiz(outline.courseId, quiz.quizId)}
        onClick={onNavigate}
        className={cn(rowClass, 'hover:bg-surface-muted')}
      >
        <StatusMark
          state={
            quiz.status === 'PASSED' ? 'done' : quiz.status === 'NOT_ATTEMPTED' ? 'todo' : 'part'
          }
        />
        <span className="flex min-w-0 flex-1 flex-col text-sm leading-snug">
          <span>{quiz.title}</span>
          <span className="text-text-muted">
            {t('quizQuestions', { count: quiz.questionCount })}
            {quiz.status === 'NOT_ATTEMPTED' ? null : `, ${tq(quiz.status)}`}
          </span>
        </span>
      </Link>
    </li>
  );

  const group = (id: string, title: string, side: string | null, rows: ReactNode) => (
    <AccordionItem key={id} value={id}>
      <AccordionTrigger className="min-h-15 gap-2 px-3 focus-visible:-outline-offset-2">
        <span className="min-w-0 flex-1 text-sm leading-snug font-semibold">{title}</span>
        {side ? <span className="shrink-0 text-sm font-normal text-text-muted">{side}</span> : null}
      </AccordionTrigger>
      <AccordionContent>
        <ul className="flex flex-col gap-0.5">{rows}</ul>
      </AccordionContent>
    </AccordionItem>
  );

  return (
    <nav aria-label={t('courseContent')} className="px-2.5 py-1.5">
      <Accordion type="multiple" defaultValue={[openUnit ?? 'quizzes']}>
        {units.map(({ unit, lessons }, index) => {
          const ids = new Set(lessons.map((lesson) => lesson.id));
          return group(
            unit.id,
            `${String(index + 1)}. ${unit.title}`,
            t('unitDone', {
              completed: lessons.filter((lesson) => lesson.status === 'COMPLETED').length,
              total: lessons.length,
            }),
            <>
              {lessons.map(lessonRow)}
              {outline.quizzes
                .filter((quiz) => quiz.lessonId && ids.has(quiz.lessonId))
                .map(quizRow)}
            </>,
          );
        })}
        {courseQuizzes.length > 0
          ? group('quizzes', t('quizzesTitle'), null, courseQuizzes.map(quizRow))
          : null}
      </Accordion>
    </nav>
  );
}
