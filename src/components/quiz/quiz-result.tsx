'use client';

import { isApiError } from '@/api/core';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { TrophyIllustration } from '@/ui/components/illustrations';
import { ProgressRing } from '@/ui/components/progress-ring';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { ArrowLeft, ListChecks, PlayCircle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { ReviewPrompt } from '@/components/review/review-dialog';
import { routes } from '@/lib/routes';
import { useAttemptReview, useQuizOverview, useStartAttempt } from './quiz-queries';

/** Quiz result (S-QZ-04..08): calm celebration, or encouragement with lessons to revise. */
export function QuizResult({ attemptId }: { attemptId: string }) {
  const t = useTranslations('quiz');
  const tc = useTranslations('common');
  const router = useRouter();
  const review = useAttemptReview(attemptId);
  const result = review.data?.result;
  const overview = useQuizOverview(result?.quizId);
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
  if (!result) {
    return (
      <div className="flex flex-col items-center gap-4" role="status" aria-label={tc('loading')}>
        <Skeleton className="size-40 rounded-full" />
        <Skeleton className="h-8 w-48" />
      </div>
    );
  }

  const courseId = overview.data?.courseId ?? null;
  const percent = Math.round(result.scorePercent);
  // Revise the first lesson the quiz points to, or, when its questions name
  // no lessons, the course's lessons from where the student left off.
  const firstSuggested = result.suggestedLessons[0];
  const reviewHref = courseId
    ? firstSuggested
      ? routes.lesson(courseId, firstSuggested.id)
      : routes.learn(courseId)
    : null;

  return (
    <div className="flex flex-col gap-6">
      {courseId ? (
        <Button asChild variant="ghost" size="sm" className="self-start">
          <Link href={routes.quiz(courseId, result.quizId)}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            {overview.data?.title}
          </Link>
        </Button>
      ) : null}

      <section className="flex flex-col items-center gap-4 rounded-card border border-border bg-surface px-5 py-8 text-center shadow-soft">
        <h1 className="sr-only">{t('resultTitle')}</h1>
        {result.passed ? <TrophyIllustration className="h-24 animate-check-pop" /> : null}
        <ProgressRing
          value={percent}
          tone={result.passed ? 'accent' : 'primary'}
          label={t('scoreLabel', { percent })}
        >
          <span className="text-4xl font-bold">{percent}%</span>
          <span className="text-text-muted">
            {t('scoreOf', { correct: result.correctCount, total: result.questionCount })}
          </span>
        </ProgressRing>

        {result.passed ? (
          <div className="flex flex-col gap-1">
            <p className="text-2xl font-bold">{t('youPassed')}</p>
            <p className="text-text-muted">{t('passedText')}</p>
          </div>
        ) : (
          <div className="flex max-w-md flex-col gap-1">
            <p className="text-2xl font-bold">{t('almostThere')}</p>
            <p className="text-text-muted">
              {t('notPassedText', { percent, pass: result.passMarkPercent })}
            </p>
          </div>
        )}

        {result.passed && result.courseCompleted && courseId ? (
          <div className="flex w-full max-w-md flex-col items-center gap-3 rounded-card bg-accent-soft px-4 py-4">
            <p className="font-semibold text-accent-dark">{t('courseCompleted')}</p>
            <p className="text-sm">{t('courseCompletedText')}</p>
            <ReviewPrompt courseId={courseId} />
          </div>
        ) : null}

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          {result.passed ? (
            courseId ? (
              <Button asChild size="lg">
                <Link href={routes.courseProgress(courseId)}>
                  <ListChecks aria-hidden="true" className="size-5" />
                  {t('backToCourse')}
                </Link>
              </Button>
            ) : null
          ) : (
            <>
              {reviewHref ? (
                <Button asChild size="lg" variant="outline">
                  <Link href={reviewHref}>
                    <PlayCircle aria-hidden="true" className="size-5" />
                    {t('reviewVideos')}
                  </Link>
                </Button>
              ) : null}
              <Button
                size="lg"
                variant="outline"
                loading={retry.isPending}
                disabled={!result.quizId}
                onClick={() => {
                  retry.mutate();
                }}
              >
                <RotateCcw aria-hidden="true" className="size-5" />
                {t('retry')}
              </Button>
            </>
          )}
        </div>
        <Button asChild variant="link">
          <Link href={routes.attemptReview(attemptId)}>{t('seeAnswers')}</Link>
        </Button>
      </section>

      {!result.passed ? (
        <section
          id="suggested"
          aria-labelledby="suggested-title"
          className="flex scroll-mt-4 flex-col gap-3"
        >
          <h2 id="suggested-title" className="text-lg font-semibold">
            {t('suggestedTitle')}
          </h2>
          {result.suggestedLessons.length > 0 && courseId ? (
            <ul className="flex flex-col gap-2">
              {result.suggestedLessons.map((lesson) => (
                <li key={lesson.id}>
                  <Link
                    href={routes.lesson(courseId, lesson.id)}
                    className="flex min-h-12 items-center gap-3 rounded-card border border-border bg-surface px-4 py-3 hover:border-primary"
                  >
                    <PlayCircle aria-hidden="true" className="size-5 shrink-0 text-primary" />
                    <span>{lesson.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-text-muted">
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
