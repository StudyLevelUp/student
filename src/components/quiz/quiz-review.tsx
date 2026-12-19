'use client';

import { isApiError } from '@/api/core';
import { Link, useRouter } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import { ArrowLeft, Check, PlayCircle, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { ZoomableImage } from '@/components/common/zoomable-image';
import { routes } from '@/lib/routes';
import { useAttemptReview, useQuizOverview } from './quiz-queries';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

/** Answer review after submission (S-QZ-10). */
export function QuizReview({ attemptId }: { attemptId: string }) {
  const t = useTranslations('quiz');
  const tc = useTranslations('common');
  const router = useRouter();
  const review = useAttemptReview(attemptId);
  const overview = useQuizOverview(review.data?.result.quizId);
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
  if (!review.data) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label={tc('loading')}>
        <Skeleton className="h-9 w-1/2" />
        <Skeleton className="h-56 w-full rounded-card" />
      </div>
    );
  }
  const courseId = overview.data?.courseId ?? null;
  const { questions } = review.data;

  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href={routes.attemptResult(attemptId)}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t('toResult')}
        </Link>
      </Button>
      <h1 className="text-2xl font-bold">{t('answersTitle')}</h1>
      <ol className="flex flex-col gap-4">
        {questions.map((question) => {
          const heading = t('questionOf', { number: question.number, total: questions.length });
          return (
            <li key={question.id}>
              <article
                aria-labelledby={`review-${question.id}`}
                className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-soft"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id={`review-${question.id}`} className="font-semibold text-text-muted">
                    {heading}
                  </h2>
                  <Badge tone={question.isCorrect ? 'success' : 'warning'}>
                    {question.isCorrect ? t('correct') : t('wrong')}
                  </Badge>
                </div>
                {question.questionText ? (
                  <p className="text-lg whitespace-pre-line">{question.questionText}</p>
                ) : null}
                {question.imageUrl ? (
                  <ZoomableImage
                    src={question.imageUrl}
                    alt={question.questionText ?? t('questionImage', { number: question.number })}
                    title={heading}
                    zoomLabel={t('zoomImage')}
                  />
                ) : null}
                <ul className="flex flex-col gap-2">
                  {question.options.map((option, position) => (
                    <li
                      key={option.id}
                      className={cn(
                        'flex items-center gap-3 rounded-control border-2 px-3 py-2',
                        option.isCorrect
                          ? 'border-success bg-success-soft'
                          : option.isSelected
                            ? 'border-warning bg-warning-soft'
                            : 'border-border',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="flex size-8 shrink-0 items-center justify-center rounded-full border font-semibold"
                      >
                        {LETTERS[position]}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        {option.optionText ? <span>{option.optionText}</span> : null}
                        {option.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived URL
                          <img
                            src={option.imageUrl}
                            alt=""
                            className="max-h-32 w-auto rounded-control"
                          />
                        ) : null}
                      </span>
                      <span className="flex shrink-0 flex-col items-end text-sm font-medium">
                        {option.isSelected ? (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1',
                              option.isCorrect ? 'text-success' : 'text-warning',
                            )}
                          >
                            {option.isCorrect ? (
                              <Check aria-hidden="true" className="size-4" />
                            ) : (
                              <X aria-hidden="true" className="size-4" />
                            )}
                            {t('yourAnswer')}
                          </span>
                        ) : null}
                        {option.isCorrect ? (
                          <span className="text-success">{t('correctAnswer')}</span>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
                {!question.selectedOptionId ? (
                  <p className="text-sm text-text-muted">{t('notAnswered')}</p>
                ) : null}
                {question.explanation ? (
                  <div className="rounded-control bg-surface-muted px-4 py-3">
                    <p className="text-sm font-semibold">{t('explanation')}</p>
                    <p className="whitespace-pre-line">{question.explanation}</p>
                  </div>
                ) : null}
                {question.reviewLesson && courseId ? (
                  <Button asChild variant="secondary" size="sm" className="self-start">
                    <Link href={routes.lesson(courseId, question.reviewLesson.id)}>
                      <PlayCircle aria-hidden="true" className="size-4" />
                      {t('watchLesson', { title: question.reviewLesson.title })}
                    </Link>
                  </Button>
                ) : null}
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
