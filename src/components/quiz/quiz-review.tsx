'use client';

import { isApiError } from '@/api/core';
import type { AttemptReviewDto } from '@/api/quizzes';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { cn } from '@/ui/lib/utils';
import { Check, Play, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/common/page';
import { StatusDot } from '@/components/common/section';
import { ZoomableImage } from '@/components/common/zoomable-image';
import { routes } from '@/lib/routes';
import {
  useAttemptReview,
  useQuizCourseId,
  useQuizOverview,
  useStartAttempt,
} from './quiz-queries';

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
  const courseId = useQuizCourseId(review.data?.result.quizId) ?? null;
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
  const { questions, result } = review.data;
  const wrongCount = questions.filter((question) => !question.isCorrect).length;
  const shown = questions.filter((question) =>
    filter === 'all' ? true : filter === 'wrong' ? !question.isCorrect : question.isCorrect,
  );

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: 'all', label: t('filterAll'), count: questions.length },
    { value: 'wrong', label: t('filterWrong'), count: wrongCount },
    { value: 'correct', label: t('filterCorrect'), count: questions.length - wrongCount },
  ];

  return (
    <>
      <PageHeader
        back={{ href: routes.attemptResult(attemptId), label: t('toResult') }}
        title={t('answersTitle')}
        description={[
          overview.data?.title,
          t('correctOf', { correct: result.correctCount, total: result.questionCount }),
        ]
          .filter(Boolean)
          .join(', ')}
      />
      <Tabs
        value={filter}
        onValueChange={(value) => {
          setFilter(value as Filter);
        }}
        className="md:-mt-2"
      >
        <TabsList aria-label={t('filterLabel')}>
          {filters.map((item) => (
            <TabsTrigger key={item.value} value={item.value} className="px-3.5">
              {item.label}
              <span className="text-xs font-normal text-text-muted">{item.count}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={filter} className="pt-0">
          {shown.length === 0 ? (
            <p className="py-8 text-ui text-text-muted">
              {filter === 'wrong' ? t('noneWrong') : t('noneCorrect')}
            </p>
          ) : (
            <ol className="divide-y divide-border">
              {shown.map((question) => (
                <li key={question.id}>
                  <Answer question={question} total={questions.length} courseId={courseId} />
                </li>
              ))}
            </ol>
          )}
        </TabsContent>
      </Tabs>
      {!result.passed ? (
        <Button
          className="self-start max-sm:w-full"
          loading={retry.isPending}
          onClick={() => {
            retry.mutate();
          }}
        >
          {t('retry')}
        </Button>
      ) : null}
    </>
  );
}

function Answer({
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
    <article aria-labelledby={`review-${question.id}`} className="flex flex-col gap-4 py-7">
      <div className="flex items-center justify-between gap-2">
        <h2 id={`review-${question.id}`} className="text-ui font-semibold">
          <span aria-hidden="true">{t('questionEyebrow', { number: question.number })}</span>
          <span className="sr-only">{heading}</span>
        </h2>
        <StatusDot tone={question.isCorrect ? 'success' : 'warning'}>
          {question.isCorrect ? t('correct') : t('wrong')}
        </StatusDot>
      </div>
      {question.questionText ? (
        <p className="text-[1.0625rem] leading-normal whitespace-pre-line">
          {question.questionText}
        </p>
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
                'flex min-h-13 items-center gap-3 rounded-control border px-4 py-2.5 text-ui',
                mark === 'correct'
                  ? 'border-success bg-surface'
                  : mark === 'chosen'
                    ? 'border-warning bg-surface'
                    : 'border-border text-text-muted',
              )}
            >
              <span aria-hidden="true" className="w-4 shrink-0">
                {mark === 'correct' ? (
                  <Check className="size-4 text-success" />
                ) : mark === 'chosen' ? (
                  <X className="size-4 text-warning" />
                ) : null}
              </span>
              <span aria-hidden="true" className="w-3 shrink-0 font-mono text-sm">
                {LETTERS[position]}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                {option.optionText ? <span>{option.optionText}</span> : null}
                {option.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived URL
                  <img src={option.imageUrl} alt="" className="max-h-32 w-auto rounded-inner" />
                ) : null}
              </span>
              {mark ? (
                <span className="shrink-0 text-sm text-text-muted">
                  {option.isSelected ? t('yourAnswer') : t('correctAnswer')}
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
      {!question.selectedOptionId ? (
        <p className="text-sm text-text-muted">{t('notAnswered')}</p>
      ) : null}
      {question.explanation || (question.reviewLesson && courseId) ? (
        <div className="flex flex-col gap-0.5 border-l-2 border-text pl-4 text-ui">
          {question.explanation ? (
            <>
              <p className="text-sm font-semibold">{t('explanation')}</p>
              <p className="whitespace-pre-line">{question.explanation}</p>
            </>
          ) : null}
          {question.reviewLesson && courseId ? (
            <Link
              href={routes.lesson(courseId, question.reviewLesson.id)}
              className="inline-flex min-h-11 items-center gap-2.5 self-start text-sm underline underline-offset-4 hover:no-underline"
            >
              <Play aria-hidden="true" className="size-3.5 shrink-0" />
              {t('watchLesson', { title: question.reviewLesson.title })}
            </Link>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
