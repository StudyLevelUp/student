'use client';

import { isApiError } from '@/api/core';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { ArrowLeft, Clock, ListChecks, PlayCircle, Target } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { routes } from '@/lib/routes';
import { useQuizAttempts, useQuizOverview, useStartAttempt } from './quiz-queries';

function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
        {icon}
      </span>
      {children}
    </li>
  );
}

/** Quiz start screen (S-QZ-01, S-QZ-05, S-QZ-11, S-QZ-13). */
export function QuizIntro({ courseId, quizId }: { courseId: string; quizId: string }) {
  const t = useTranslations('quiz');
  const tp = useTranslations('player');
  const tc = useTranslations('common');
  const format = useFormatter();
  const overview = useQuizOverview(quizId);
  const attempts = useQuizAttempts(quizId);
  const start = useStartAttempt(quizId);

  const back = (
    <Button asChild variant="ghost" size="sm" className="self-start">
      <Link href={routes.learn(courseId)}>
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('backToCourse')}
      </Link>
    </Button>
  );

  if (overview.isPending) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label={tc('loading')}>
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-48 w-full rounded-card" />
      </div>
    );
  }
  if (overview.isError) {
    const { error } = overview;
    if (isApiError(error) && (error.status === 403 || error.status === 404)) {
      return (
        <EmptyState
          title={error.status === 403 ? tp('notEnrolledTitle') : t('loadError')}
          action={
            <Button asChild>
              <Link href={routes.myCourses}>{tp('backToCourses')}</Link>
            </Button>
          }
        />
      );
    }
    return (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void overview.refetch()}>{tc('retry')}</Button>}
      />
    );
  }

  const quiz = overview.data;
  const resume = Boolean(quiz.openAttemptId);
  const history = attempts.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      {back}
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Badge tone={quiz.isRequired ? 'primary' : 'neutral'}>
            {quiz.isRequired ? t('required') : t('practice')}
          </Badge>
          {quiz.status === 'PASSED' ? <Badge tone="success">{t('passed')}</Badge> : null}
        </div>
        <h1 className="text-2xl font-bold md:text-3xl">{quiz.title}</h1>
      </header>

      <section className="flex flex-col gap-5 rounded-card border border-border bg-surface p-5 shadow-soft">
        <ul className="flex flex-col gap-3">
          <Fact icon={<ListChecks aria-hidden="true" className="size-5" />}>
            {t('questions', { count: quiz.questionCount })}
          </Fact>
          <Fact icon={<Target aria-hidden="true" className="size-5" />}>
            {t('passMark', { percent: quiz.passMarkPercent })}
          </Fact>
          <Fact icon={<Clock aria-hidden="true" className="size-5" />}>
            {quiz.timeLimitSeconds
              ? t('timeLimit', { minutes: Math.ceil(quiz.timeLimitSeconds / 60) })
              : t('noTimeLimit')}
          </Fact>
        </ul>
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold">{t('instructions')}</h2>
          {quiz.instructions ? <p className="whitespace-pre-line">{quiz.instructions}</p> : null}
          <p className="text-text-muted">{t('rules')}</p>
        </div>
        {quiz.questionCount === 0 ? (
          <p className="rounded-control bg-surface-muted px-3 py-2 text-text-muted">{t('empty')}</p>
        ) : (
          <Button
            size="lg"
            fullWidth="mobile"
            className="self-start"
            loading={start.isPending}
            onClick={() => {
              start.mutate();
            }}
          >
            <PlayCircle aria-hidden="true" className="size-5" />
            {resume ? t('resume') : quiz.attemptCount > 0 ? t('retry') : t('start')}
          </Button>
        )}
      </section>

      {history.length > 0 ? (
        <section aria-labelledby="attempts-title" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="attempts-title" className="text-lg font-semibold">
              {t('attemptsTitle')}
            </h2>
            {quiz.bestScorePercent !== null ? (
              <p className="text-sm text-text-muted">
                {t('bestScore', { score: Math.round(quiz.bestScorePercent) })}
              </p>
            ) : null}
          </div>
          <ul className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface">
            {history.map((attempt) => (
              <li key={attempt.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {t('attemptRow', { number: attempt.attemptNumber })}
                  </p>
                  <p className="text-sm text-text-muted">
                    <time dateTime={attempt.submittedAt ?? attempt.startedAt}>
                      {format.dateTime(new Date(attempt.submittedAt ?? attempt.startedAt), {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </time>
                  </p>
                </div>
                {attempt.isOpen ? (
                  <span className="text-sm text-text-muted">{t('attemptOpen')}</span>
                ) : (
                  <>
                    <span className="font-semibold tabular-nums">
                      {t('scoreShort', { score: Math.round(attempt.scorePercent ?? 0) })}
                    </span>
                    <Badge tone={attempt.passed ? 'success' : 'neutral'}>
                      {attempt.passed ? t('passed') : t('notPassed')}
                    </Badge>
                    <Button asChild variant="link" size="sm">
                      <Link href={routes.attemptResult(attempt.id)}>{t('viewResult')}</Link>
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
