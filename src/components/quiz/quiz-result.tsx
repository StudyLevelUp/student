'use client';

import { isApiError } from '@/api/core';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import { Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { PageHeader, rowsBox } from '@/components/common/page';
import { Section } from '@/components/common/section';
import { ReviewPrompt } from '@/components/review/review-dialog';
import { nextLesson, outlineLessons } from '@/lib/player';
import { routes } from '@/lib/routes';
import {
  useAttemptReview,
  useCourseOutline,
  useQuizAttempts,
  useQuizCourseId,
  useQuizOverview,
  useStartAttempt,
} from './quiz-queries';
import { useDateFormat } from '@/lib/use-date-format';

/** Quiz result (S-QZ-04..08): calm celebration, or encouragement with lessons to revise. */
export function QuizResult({ attemptId }: { attemptId: string }) {
  const t = useTranslations('quiz');
  const tc = useTranslations('common');
  const formatDate = useDateFormat();
  const router = useRouter();
  const review = useAttemptReview(attemptId);
  const result = review.data?.result;
  const overview = useQuizOverview(result?.quizId);
  const foundCourseId = useQuizCourseId(result?.quizId);
  const outline = useCourseOutline(foundCourseId);
  const attempts = useQuizAttempts(result?.quizId ?? '');
  const retry = useStartAttempt(result?.quizId ?? '');
  const notSubmitted = isApiError(review.error, 'QUIZ_ATTEMPT_NOT_SUBMITTED');

  useEffect(() => {
    if (notSubmitted) router.replace(routes.attempt(attemptId));
  }, [notSubmitted, router, attemptId]);

  if (review.isError && !notSubmitted) {
    return (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void review.refetch()}>{tc('retry')}</Button>}
      />
    );
  }
  // The way back needs the course, so wait for it: the page never jumps.
  if (!result || !review.data || foundCourseId === undefined) {
    return (
      <div className="flex flex-col gap-8" role="status" aria-label={tc('loading')}>
        <Skeleton className="h-16 w-1/2" />
        <Skeleton className="h-46 w-full rounded-card" />
      </div>
    );
  }

  const courseId = foundCourseId;
  const percent = Math.round(result.scorePercent);
  const passed = result.passed;

  // The attempt just before this one, to show the change.
  const previous = (attempts.data ?? [])
    .filter(
      (item) =>
        !item.isOpen && item.scorePercent !== null && item.attemptNumber < result.attemptNumber,
    )
    .sort((a, b) => b.attemptNumber - a.attemptNumber)[0];
  const last = previous ? Math.round(previous.scorePercent ?? 0) : null;

  // Wrong answers per lesson, from the answers.
  const wrongByLesson = new Map<string, number>();
  const wrongLessons = new Map<string, { id: string; title: string }>();
  for (const question of review.data.questions) {
    if (!question.isCorrect && question.reviewLesson) {
      const id = question.reviewLesson.id;
      wrongByLesson.set(id, (wrongByLesson.get(id) ?? 0) + 1);
      wrongLessons.set(id, question.reviewLesson);
    }
  }

  // The API suggests lessons only when the quiz was not passed.
  const suggested =
    result.suggestedLessons.length > 0 ? result.suggestedLessons : [...wrongLessons.values()];
  // Questions without a lesson of their own: the lesson this quiz is for.
  const ownLesson =
    !passed && outline.data
      ? outlineLessons(outline.data).find((lesson) => lesson.id === overview.data?.lessonId)
      : undefined;
  const revise = suggested.length > 0 ? suggested : ownLesson ? [ownLesson] : [];
  const wrongTotal = result.questionCount - result.correctCount;
  const seeAnswers = (
    <Button asChild variant={passed ? 'primary' : 'outline'}>
      <Link href={routes.attemptReview(attemptId)}>{t('seeAnswers')}</Link>
    </Button>
  );
  const tryAgain = (
    <Button
      variant={passed ? 'outline' : 'primary'}
      className={cn(passed && 'border-text bg-transparent hover:bg-highlight-hover')}
      loading={retry.isPending}
      disabled={!result.quizId}
      onClick={() => {
        retry.mutate();
      }}
    >
      {t('retry')}
    </Button>
  );
  // After a pass: the next lesson, else a quiz still needed to finish.
  const next = passed && outline.data ? nextLesson(outline.data) : null;
  const nextQuiz =
    passed && !next
      ? outline.data?.quizzes.find(
          (quiz) => quiz.isRequired && quiz.status !== 'PASSED' && quiz.quizId !== result.quizId,
        )
      : undefined;
  const finished = passed && result.courseCompleted && courseId !== null;

  return (
    <>
      <PageHeader
        back={
          courseId
            ? {
                href: routes.courseProgress(courseId),
                label: t('backToCourse'),
              }
            : { href: routes.myCourses, label: t('toMyCourses') }
        }
        title={overview.data?.title ?? t('resultTitle')}
        description={
          <>
            {t('attemptRow', { number: result.attemptNumber })},{' '}
            <time dateTime={result.submittedAt}>
              {formatDate(result.submittedAt, { dateStyle: 'long' })}
            </time>
          </>
        }
      />

      <section
        className={cn(
          'grid items-center gap-x-12 gap-y-5 rounded-card p-5 md:grid-cols-[auto_minmax(0,1fr)] md:p-9 lg:grid-cols-[auto_minmax(0,1fr)_auto]',
          passed ? 'bg-highlight' : 'border border-border bg-surface',
        )}
      >
        <p
          aria-label={t('scoreLabel', { percent })}
          className="text-[4.5rem] leading-none font-semibold tracking-[-0.055em] md:text-[7rem]"
          data-numeric
        >
          {percent}%
        </p>
        <div className="flex max-w-lg flex-col gap-1">
          <h2 className="text-2xl leading-tight font-semibold tracking-[-0.025em] md:text-[1.75rem]">
            {passed ? t('youPassed') : t('almostThere')}
          </h2>
          <p className="text-ui">
            {t('correctOf', { correct: result.correctCount, total: result.questionCount })}.
            {last === null ? null : ` ${t('lastScore', { score: last })}`}
          </p>
          <div className="mt-3">
            <div
              aria-hidden="true"
              className={cn('relative h-2.5 rounded-full', passed ? 'bg-text/20' : 'bg-track')}
            >
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-primary"
                style={{ width: `${String(Math.min(100, percent))}%` }}
              />
              <span
                className={cn(
                  'absolute -inset-y-1.5 w-1.5 -translate-x-1/2 border-x-2 bg-text',
                  passed ? 'border-highlight' : 'border-surface',
                )}
                style={{ left: `${String(result.passMarkPercent)}%` }}
              />
            </div>
            {/* Under its mark, but never past the end of the bar. */}
            <div className="mt-2.5 flex text-sm">
              <span
                aria-hidden="true"
                style={{ flexGrow: result.passMarkPercent, flexBasis: 0 }}
                className="min-w-0"
              />
              <span className="-ml-12 whitespace-nowrap">
                {t('passMarkShort', { percent: result.passMarkPercent })}
              </span>
              <span
                aria-hidden="true"
                style={{ flexGrow: 100 - result.passMarkPercent, flexBasis: 0 }}
                className="min-w-0"
              />
            </div>
          </div>
          {!passed && revise.length > 0 ? (
            <p className="mt-1 text-ui text-text-muted">
              {t('notPassedResultText', { count: revise.length })}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2 *:flex-1 md:col-span-2 md:*:flex-none lg:col-span-1 lg:flex-col lg:*:w-full">
          {passed ? seeAnswers : tryAgain}
          {passed ? tryAgain : seeAnswers}
        </div>
      </section>

      <div
        className={cn(
          'grid items-start gap-8',
          finished && 'lg:grid-cols-[minmax(0,1fr)_25.25rem]',
        )}
      >
        {revise.length > 0 || !passed ? (
          <Section
            id="suggested-title"
            title={t('suggestedTitle', { count: revise.length })}
            description={
              suggested.length > 0 ? t('suggestedHint', { count: wrongTotal }) : undefined
            }
            className="gap-4"
          >
            {revise.length > 0 && courseId ? (
              <ul className={rowsBox}>
                {revise.map((lesson) => {
                  const wrong = wrongByLesson.get(lesson.id) ?? 0;
                  return (
                    <li key={lesson.id} className="flex items-center gap-4 px-5 py-3.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-ui font-semibold">{lesson.title}</p>
                        {wrong > 0 ? (
                          <p className="text-sm text-text-muted">
                            {t('wrongInLesson', { count: wrong })}
                          </p>
                        ) : null}
                      </div>
                      <Button asChild variant="outline">
                        <Link href={routes.lesson(courseId, lesson.id)}>
                          <Play aria-hidden="true" className="size-4" />
                          {t('watch')}
                          <span className="sr-only">: {lesson.title}</span>
                        </Link>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-ui text-text-muted">
                {t('noSuggestions')}{' '}
                {courseId ? (
                  <Link
                    href={routes.courseProgress(courseId)}
                    className="text-text underline underline-offset-4 hover:no-underline"
                  >
                    {t('openLessons')}
                  </Link>
                ) : null}
              </p>
            )}
          </Section>
        ) : null}

        {!finished && courseId && (next || nextQuiz) ? (
          <Section id="next-title" title={t('nextTitle')} className="gap-4">
            <div className={rowsBox}>
              <div className="flex items-center gap-4 px-5 py-3.5">
                <p className="min-w-0 flex-1 text-ui font-semibold">
                  {next?.title ?? nextQuiz?.title}
                </p>
                <Button asChild variant="outline">
                  {next ? (
                    <Link href={routes.lesson(courseId, next.id)}>
                      <Play aria-hidden="true" className="size-4" />
                      {t('watch')}
                      <span className="sr-only">: {next.title}</span>
                    </Link>
                  ) : (
                    <Link href={routes.quiz(courseId, nextQuiz?.quizId ?? '')}>{t('start')}</Link>
                  )}
                </Button>
              </div>
            </div>
          </Section>
        ) : null}

        {finished ? (
          <section
            aria-labelledby="finished-title"
            className="flex flex-col gap-1 rounded-card border border-border bg-surface p-6"
          >
            <h2 id="finished-title" className="text-[1.0625rem] font-semibold">
              {t('courseCompleted')}
            </h2>
            <p className="text-ui text-text-muted">{t('courseCompletedText')}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <ReviewPrompt courseId={courseId} />
              <Button asChild variant="ghost">
                <Link href={routes.courses}>{t('findNext')}</Link>
              </Button>
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
