'use client';

import { isApiError } from '@/api/core';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { ProgressRing } from '@/ui/components/progress-ring';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import {
  ChevronLeft,
  ChevronRight,
  ListChecks,
  PartyPopper,
  PlayCircle,
  RotateCcw,
} from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { ReviewPrompt } from '@/components/review/review-dialog';
import { routes } from '@/lib/routes';
import {
  useAttemptReview,
  useQuizAttempts,
  useQuizOverview,
  useStartAttempt,
} from './quiz-queries';

function Stat({ value, label, tone }: { value: string; label: string; tone?: 'success' }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-control bg-surface-muted px-4 py-3">
      <span
        className={cn(
          'text-lg font-semibold tabular-nums',
          tone === 'success' ? 'text-success' : 'text-text',
        )}
      >
        {value}
      </span>
      <span className="text-sm text-text-muted">{label}</span>
    </div>
  );
}

/** Quiz result (S-QZ-04..08): calm celebration, or encouragement with lessons to revise. */
export function QuizResult({ attemptId }: { attemptId: string }) {
  const t = useTranslations('quiz');
  const tc = useTranslations('common');
  const format = useFormatter();
  const router = useRouter();
  const review = useAttemptReview(attemptId);
  const result = review.data?.result;
  const overview = useQuizOverview(result?.quizId);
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
  if (!result || !review.data) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label={tc('loading')}>
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-72 w-full rounded-card" />
      </div>
    );
  }

  const courseId = overview.data?.courseId ?? null;
  const percent = Math.round(result.scorePercent);
  const passed = result.passed;

  // The attempt just before this one, to show the change.
  const previous = (attempts.data ?? [])
    .filter(
      (item) =>
        !item.isOpen && item.scorePercent !== null && item.attemptNumber < result.attemptNumber,
    )
    .sort((a, b) => b.attemptNumber - a.attemptNumber)[0];
  const change = previous ? percent - Math.round(previous.scorePercent ?? 0) : null;

  // Wrong answers per suggested lesson, from the answers.
  const wrongByLesson = new Map<string, number>();
  for (const question of review.data.questions) {
    if (!question.isCorrect && question.reviewLesson) {
      const id = question.reviewLesson.id;
      wrongByLesson.set(id, (wrongByLesson.get(id) ?? 0) + 1);
    }
  }

  const seeAnswers = (
    <Button asChild size="lg" variant="outline">
      <Link href={routes.attemptReview(attemptId)}>
        <ListChecks aria-hidden="true" className="size-5" />
        {t('seeAnswers')}
      </Link>
    </Button>
  );

  return (
    <div className="flex flex-col gap-6">
      {courseId ? (
        <Link
          href={routes.quiz(courseId, result.quizId)}
          className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-text hover:text-primary"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          {overview.data?.title}
        </Link>
      ) : null}

      <section className="overflow-hidden rounded-card border border-border bg-surface shadow-soft">
        <h1 className="sr-only">{t('resultTitle')}</h1>
        <div
          className={cn(
            'grid items-center gap-6 p-6 text-center md:grid-cols-[auto_minmax(0,1fr)] md:gap-9 md:p-8 md:text-left',
            passed && 'bg-gradient-to-b from-accent-soft/60 to-surface to-60%',
          )}
        >
          <ProgressRing
            value={percent}
            size={176}
            tone={passed ? 'accent' : 'primary'}
            label={t('scoreLabel', { percent })}
            className="mx-auto"
          >
            <span className="text-4xl font-bold tabular-nums">{percent}%</span>
            <span className="text-sm text-text-muted">
              {t('correctOf', { correct: result.correctCount, total: result.questionCount })}
            </span>
          </ProgressRing>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
                {t('attemptRow', { number: result.attemptNumber })} ·{' '}
                <time dateTime={result.submittedAt}>
                  {format.dateTime(new Date(result.submittedAt), { dateStyle: 'medium' })}
                </time>
              </p>
              <p className="text-2xl font-bold md:text-3xl">
                {passed ? t('youPassed') : t('almostThere')}
              </p>
              <p className="text-text-muted">
                {passed
                  ? t('passedResultText', { pass: result.passMarkPercent })
                  : t('notPassedResultText', { percent, pass: result.passMarkPercent })}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-left md:gap-3">
              <Stat value={`${String(percent)}%`} label={t('statScore')} />
              <Stat value={`${String(result.passMarkPercent)}%`} label={t('statPass')} />
              {change === null ? (
                <Stat
                  value={`${String(result.correctCount)} / ${String(result.questionCount)}`}
                  label={t('statCorrect')}
                />
              ) : change > 0 ? (
                <Stat value={`+${String(change)}%`} label={t('statBetter')} tone="success" />
              ) : change === 0 ? (
                <Stat value="=" label={t('statSame')} />
              ) : (
                <Stat value={`${String(change)}%`} label={t('statLower')} />
              )}
            </div>
          </div>
        </div>

        {passed && result.courseCompleted && courseId ? (
          <div className="mx-6 mb-6 flex flex-col gap-3 rounded-card bg-success-soft px-5 py-4 md:mx-8 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-0.5">
              <p className="inline-flex items-center gap-2 font-semibold text-success">
                <PartyPopper aria-hidden="true" className="size-5" />
                {t('courseCompleted')}
              </p>
              <p className="text-sm">{t('courseCompletedText')}</p>
            </div>
            <ReviewPrompt courseId={courseId} />
          </div>
        ) : null}

        <div className="flex flex-col gap-3 border-t border-border bg-background px-6 py-4 sm:flex-row sm:items-center md:px-8">
          {passed ? (
            <>
              {courseId ? (
                <Button asChild size="lg">
                  <Link href={routes.courseProgress(courseId)}>{t('backToCourse')}</Link>
                </Button>
              ) : null}
              {seeAnswers}
            </>
          ) : (
            <>
              <Button
                size="lg"
                loading={retry.isPending}
                disabled={!result.quizId}
                onClick={() => {
                  retry.mutate();
                }}
              >
                {retry.isPending ? null : <RotateCcw aria-hidden="true" className="size-5" />}
                {t('retry')}
              </Button>
              {seeAnswers}
              {courseId ? (
                <Button asChild variant="ghost" className="sm:ml-auto">
                  <Link href={routes.courseProgress(courseId)}>{t('backToCourse')}</Link>
                </Button>
              ) : null}
            </>
          )}
        </div>
      </section>

      {!passed ? (
        <section
          id="suggested"
          aria-labelledby="suggested-title"
          className="flex scroll-mt-4 flex-col gap-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="suggested-title" className="text-lg font-semibold">
              {t('suggestedTitle')}
            </h2>
            {result.suggestedLessons.length > 0 ? (
              <p className="text-sm text-text-muted">{t('suggestedHint')}</p>
            ) : null}
          </div>
          {result.suggestedLessons.length > 0 && courseId ? (
            <ul className="flex flex-col gap-2">
              {result.suggestedLessons.map((lesson) => {
                const wrong = wrongByLesson.get(lesson.id) ?? 0;
                return (
                  <li key={lesson.id}>
                    <Link
                      href={routes.lesson(courseId, lesson.id)}
                      className="group flex min-h-16 items-center gap-4 rounded-card border border-border bg-surface p-3 pr-4 transition-colors duration-150 ease-calm hover:border-border-strong"
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-14 shrink-0 items-center justify-center rounded-control bg-stage text-white"
                      >
                        <PlayCircle className="size-5" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="font-semibold">{lesson.title}</span>
                        {wrong > 0 ? (
                          <span className="text-sm text-text-muted">
                            {t('wrongInLesson', { count: wrong })}
                          </span>
                        ) : null}
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className="size-5 shrink-0 text-text-muted transition-transform duration-150 ease-calm group-hover:translate-x-0.5"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-card border border-border bg-surface px-4 py-3 text-text-muted">
              {t('noSuggestions')}{' '}
              {courseId ? (
                <Link href={routes.learn(courseId)} className="font-medium text-primary underline">
                  {t('openLessons')}
                </Link>
              ) : null}
            </p>
          )}
        </section>
      ) : null}
    </div>
  );
}
