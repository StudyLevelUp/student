'use client';

import { isApiError } from '@/api/core';
import type { AttemptReviewDto } from '@/api/quizzes';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import { Check, ChevronLeft, Lightbulb, PlayCircle, RotateCcw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { ZoomableImage } from '@/components/common/zoomable-image';
import { routes } from '@/lib/routes';
import { useAttemptReview, useQuizOverview, useStartAttempt } from './quiz-queries';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
type Filter = 'all' | 'wrong' | 'correct';
type ReviewQuestion = AttemptReviewDto['questions'][number];

/** Answer review after submission (S-QZ-10). */
export function QuizReview({ attemptId }: { attemptId: string }) {
  const t = useTranslations('quiz');
  const tc = useTranslations('common');
  const router = useRouter();
  const review = useAttemptReview(attemptId);
  const overview = useQuizOverview(review.data?.result.quizId);
  const retry = useStartAttempt(review.data?.result.quizId ?? '');
  const notSubmitted = isApiError(review.error, 'QUIZ_ATTEMPT_NOT_SUBMITTED');
  const [filter, setFilter] = useState<Filter>('all');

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
  const { questions, result } = review.data;
  const wrongCount = questions.filter((question) => !question.isCorrect).length;
  const shown = questions.filter((question) =>
    filter === 'all' ? true : filter === 'wrong' ? !question.isCorrect : question.isCorrect,
  );

  const jump = (question: ReviewQuestion) => {
    const visible =
      filter === 'all' || (filter === 'wrong' ? !question.isCorrect : question.isCorrect);
    if (!visible) setFilter('all');
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`answer-${question.id}`);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target?.focus({ preventScroll: true });
    });
  };

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: 'all', label: t('filterAll'), count: questions.length },
    { value: 'wrong', label: t('filterWrong'), count: wrongCount },
    { value: 'correct', label: t('filterCorrect'), count: questions.length - wrongCount },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Link
        href={routes.attemptResult(attemptId)}
        className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-text hover:text-primary"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
        {t('toResult')}
      </Link>

      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold md:text-3xl">{t('answersTitle')}</h1>
          <p className="text-sm text-text-muted">
            {overview.data?.title ? `${overview.data.title} · ` : null}
            {t('attemptRow', { number: result.attemptNumber })} ·{' '}
            {t('correctOf', { correct: result.correctCount, total: result.questionCount })}
          </p>
        </div>
        <div role="group" aria-label={t('filterLabel')} className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              onClick={() => {
                setFilter(item.value);
              }}
              className={cn(
                'inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors duration-150 ease-calm',
                filter === item.value
                  ? 'border-text bg-text text-surface'
                  : 'border-border bg-surface text-text hover:border-border-strong',
              )}
            >
              {item.label}
              <span
                className={cn(
                  'text-xs tabular-nums',
                  filter === item.value ? 'text-surface/70' : 'text-text-muted',
                )}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside
          aria-labelledby="map-title"
          className="hidden flex-col gap-4 rounded-card border border-border bg-surface p-4 shadow-soft lg:sticky lg:top-20 lg:flex"
        >
          <h2 id="map-title" className="font-semibold">
            {t('navigator')}
          </h2>
          <ol className="grid grid-cols-5 gap-1.5">
            {questions.map((question) => (
              <li key={question.id}>
                <button
                  type="button"
                  aria-label={t('goToQuestion', {
                    number: question.number,
                    state: question.isCorrect ? t('correct') : t('wrong'),
                  })}
                  onClick={() => {
                    jump(question);
                  }}
                  className={cn(
                    'flex h-10 w-full items-center justify-center rounded-control border text-sm font-semibold tabular-nums transition-colors duration-150 ease-calm',
                    question.isCorrect
                      ? 'border-success/30 bg-success-soft text-success hover:border-success'
                      : 'border-warning/30 bg-warning-soft text-warning hover:border-warning',
                  )}
                >
                  {question.number}
                </button>
              </li>
            ))}
          </ol>
          <p aria-hidden="true" className="flex gap-4 text-xs text-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] border border-success/40 bg-success-soft" />
              {t('correct')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] border border-warning/40 bg-warning-soft" />
              {t('wrong')}
            </span>
          </p>
          {!result.passed ? (
            <Button
              fullWidth
              loading={retry.isPending}
              onClick={() => {
                retry.mutate();
              }}
            >
              {retry.isPending ? null : <RotateCcw aria-hidden="true" className="size-4" />}
              {t('retry')}
            </Button>
          ) : null}
        </aside>

        <div className="flex min-w-0 flex-col gap-4">
          {shown.length === 0 ? (
            <p className="rounded-card border border-border bg-surface px-5 py-6 text-center text-text-muted">
              {filter === 'wrong' ? t('noneWrong') : t('noneCorrect')}
            </p>
          ) : (
            <ol className="flex flex-col gap-4">
              {shown.map((question) => (
                <li key={question.id}>
                  <AnswerCard question={question} total={questions.length} courseId={courseId} />
                </li>
              ))}
            </ol>
          )}
          {!result.passed ? (
            <Button
              size="lg"
              className="lg:hidden"
              loading={retry.isPending}
              onClick={() => {
                retry.mutate();
              }}
            >
              {retry.isPending ? null : <RotateCcw aria-hidden="true" className="size-5" />}
              {t('retry')}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function AnswerCard({
  question,
  total,
  courseId,
}: {
  question: ReviewQuestion;
  total: number;
  courseId: string | null;
}) {
  const t = useTranslations('quiz');
  const heading = t('questionOf', { number: question.number, total });
  return (
    <article
      id={`answer-${question.id}`}
      tabIndex={-1}
      aria-labelledby={`review-${question.id}`}
      className="flex scroll-mt-24 flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-soft focus:outline-none md:p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id={`review-${question.id}`}
          className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase"
        >
          <span aria-hidden="true">{t('questionEyebrow', { number: question.number })}</span>
          <span className="sr-only">{heading}</span>
        </h2>
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
            question.isCorrect ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning',
          )}
        >
          {question.isCorrect ? (
            <Check aria-hidden="true" className="size-3.5" />
          ) : (
            <X aria-hidden="true" className="size-3.5" />
          )}
          {question.isCorrect ? t('correct') : t('wrong')}
        </span>
      </div>
      {question.questionText ? (
        <p className="text-lg leading-relaxed whitespace-pre-line">{question.questionText}</p>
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
        {question.options.map((option, position) => {
          const mark = option.isCorrect ? 'correct' : option.isSelected ? 'chosen' : null;
          return (
            <li
              key={option.id}
              className={cn(
                'flex min-h-12 items-center gap-3 rounded-control border py-2 pr-4 pl-2.5',
                mark === 'correct'
                  ? 'border-success bg-success-soft'
                  : mark === 'chosen'
                    ? 'border-warning/60 bg-warning-soft'
                    : 'border-border',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-control border text-sm font-semibold',
                  mark === 'correct'
                    ? 'border-success bg-success text-on-primary'
                    : mark === 'chosen'
                      ? 'border-warning bg-warning text-on-primary'
                      : 'border-border text-text-muted',
                )}
              >
                {LETTERS[position]}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                {option.optionText ? <span>{option.optionText}</span> : null}
                {option.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived URL
                  <img src={option.imageUrl} alt="" className="max-h-32 w-auto rounded-control" />
                ) : null}
              </span>
              <span className="flex shrink-0 flex-col items-end gap-0.5 text-sm font-semibold">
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
                {option.isCorrect && !option.isSelected ? (
                  <span className="inline-flex items-center gap-1 text-success">
                    <Check aria-hidden="true" className="size-4" />
                    {t('correctAnswer')}
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
      {!question.selectedOptionId ? (
        <p className="text-sm text-text-muted">{t('notAnswered')}</p>
      ) : null}
      {question.explanation ? (
        <div className="flex gap-3 rounded-control bg-primary-soft px-4 py-3">
          <Lightbulb aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-semibold text-primary-hover">{t('explanation')}</p>
            <p className="whitespace-pre-line">{question.explanation}</p>
          </div>
        </div>
      ) : null}
      {question.reviewLesson && courseId ? (
        <Button asChild variant="outline" size="sm" className="self-start">
          <Link href={routes.lesson(courseId, question.reviewLesson.id)}>
            <PlayCircle aria-hidden="true" className="size-4" />
            {t('watchLesson', { title: question.reviewLesson.title })}
          </Link>
        </Button>
      ) : null}
    </article>
  );
}
