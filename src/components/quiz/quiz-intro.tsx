'use client';

import { isApiError } from '@/api/core';
import type { AttemptHistoryItemDto } from '@/api/quizzes';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import {
  Check,
  ChevronLeft,
  CircleCheck,
  Clock,
  ListChecks,
  Lock,
  PlayCircle,
  RotateCcw,
  Target,
} from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { routes } from '@/lib/routes';
import {
  useCourseOutline,
  useQuizAttempts,
  useQuizOverview,
  useStartAttempt,
} from './quiz-queries';

function Fact({ icon, value, label }: { icon: ReactNode; value: string; label: string }) {
  return (
    <li className="flex items-center gap-3 rounded-card border border-border bg-surface px-3 py-3 sm:px-4 sm:py-3.5">
      <span className="hidden size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary sm:flex">
        {icon}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-lg leading-tight font-semibold tabular-nums">{value}</span>
        <span className="text-sm text-text-muted">{label}</span>
      </span>
    </li>
  );
}

/** Quiz start screen (S-QZ-01, S-QZ-05, S-QZ-11, S-QZ-13). */
export function QuizIntro({ courseId, quizId }: { courseId: string; quizId: string }) {
  const t = useTranslations('quiz');
  const tp = useTranslations('player');
  const tc = useTranslations('common');
  const overview = useQuizOverview(quizId);
  const attempts = useQuizAttempts(quizId);
  const outline = useCourseOutline(courseId);
  const start = useStartAttempt(quizId);

  const back = (
    <Link
      href={routes.learn(courseId)}
      className="inline-flex items-center gap-1.5 self-start rounded-control text-sm font-semibold text-text hover:text-primary"
    >
      <ChevronLeft aria-hidden="true" className="size-4" />
      {t('backToCourse')}
    </Link>
  );

  if (overview.isPending) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label={tc('loading')}>
        <Skeleton className="h-5 w-40" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <Skeleton className="h-96 w-full rounded-card" />
          <Skeleton className="h-56 w-full rounded-card" />
        </div>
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
  const passed = quiz.status === 'PASSED';
  const best = quiz.bestScorePercent === null ? null : Math.round(quiz.bestScorePercent);
  const minutes = quiz.timeLimitSeconds ? Math.ceil(quiz.timeLimitSeconds / 60) : null;
  const courseTitle = outline.data?.title;

  const startLabel = resume ? t('resume') : quiz.attemptCount > 0 ? t('retry') : t('start');
  const StartIcon = resume ? PlayCircle : quiz.attemptCount > 0 ? RotateCcw : PlayCircle;
  const startHint = resume
    ? t('resumeHint')
    : quiz.attemptCount > 0
      ? best === null
        ? t('nextAttempt', { number: quiz.attemptCount + 1 })
        : t('nextAttemptBest', { number: quiz.attemptCount + 1, score: best })
      : t('startHint');

  return (
    <div className="flex flex-col gap-5">
      {back}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <section className="overflow-hidden rounded-card border border-border bg-surface shadow-soft">
          <div className="flex flex-col gap-5 p-5 md:p-7">
            <header className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                <Badge tone={quiz.isRequired ? 'primary' : 'neutral'}>
                  {quiz.isRequired ? <Lock aria-hidden="true" className="size-3.5" /> : null}
                  {quiz.isRequired ? t('required') : t('practice')}
                </Badge>
                {passed ? (
                  <Badge tone="success">
                    <CircleCheck aria-hidden="true" className="size-3.5" />
                    {t('passed')}
                  </Badge>
                ) : null}
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm text-text-muted">
                  {courseTitle ? `${courseTitle} · ` : null}
                  {quiz.lessonId ? t('lessonQuiz') : t('finalQuiz')}
                </p>
                <h1 className="text-2xl leading-snug font-bold text-balance md:text-3xl">
                  {quiz.title}
                </h1>
              </div>
            </header>
            <ul className="grid grid-cols-3 gap-2 sm:gap-3">
              <Fact
                icon={<ListChecks aria-hidden="true" className="size-5" />}
                value={String(quiz.questionCount)}
                label={t('factQuestions', { count: quiz.questionCount })}
              />
              <Fact
                icon={<Target aria-hidden="true" className="size-5" />}
                value={t('scoreShort', { score: quiz.passMarkPercent })}
                label={t('factPass')}
              />
              <Fact
                icon={<Clock aria-hidden="true" className="size-5" />}
                value={minutes === null ? t('factNoLimit') : t('factMinutes', { minutes })}
                label={minutes === null ? t('factNoLimitText') : t('factTimeText')}
              />
            </ul>
          </div>

          <div className="flex flex-col gap-4 border-t border-border bg-surface-muted/60 p-5 md:px-7 md:py-6">
            <h2 className="font-semibold">{t('instructions')}</h2>
            {quiz.instructions ? (
              <div className="rounded-control border-l-[3px] border-accent bg-surface px-4 py-3">
                <p className="text-sm text-text-muted">{t('fromTeacher')}</p>
                <p className="mt-0.5 whitespace-pre-line">{quiz.instructions}</p>
              </div>
            ) : null}
            <ul className="flex flex-col gap-2.5">
              {[t('rule1'), t('rule2'), t('rule3')].map((rule) => (
                <li key={rule} className="flex items-start gap-2.5">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
                  <span>{rule}</span>
                </li>
              ))}
              {minutes !== null ? (
                <li className="flex items-start gap-2.5">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
                  <span>{t('ruleTimer', { minutes })}</span>
                </li>
              ) : null}
            </ul>
          </div>

          <div className="flex flex-col gap-3 border-t border-border p-5 sm:flex-row sm:items-center md:px-7">
            {quiz.questionCount === 0 ? (
              <p className="w-full rounded-control bg-surface-muted px-4 py-3 text-text-muted">
                {t('empty')}
              </p>
            ) : (
              <>
                <Button
                  size="lg"
                  fullWidth="mobile"
                  loading={start.isPending}
                  onClick={() => {
                    start.mutate();
                  }}
                >
                  {start.isPending ? null : <StartIcon aria-hidden="true" className="size-5" />}
                  {startLabel}
                </Button>
                <p className="text-sm text-text-muted">{startHint}</p>
              </>
            )}
          </div>
        </section>

        <AttemptsCard
          history={history}
          best={best}
          passMark={quiz.passMarkPercent}
          loading={attempts.isPending}
        />
      </div>
    </div>
  );
}

function AttemptsCard({
  history,
  best,
  passMark,
  loading,
}: {
  history: readonly AttemptHistoryItemDto[];
  best: number | null;
  passMark: number;
  loading: boolean;
}) {
  const t = useTranslations('quiz');
  const format = useFormatter();

  if (loading) return <Skeleton className="h-48 w-full rounded-card" />;

  return (
    <section
      aria-labelledby="attempts-title"
      className="flex flex-col rounded-card border border-border bg-surface shadow-soft lg:sticky lg:top-20"
    >
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-end justify-between gap-3">
          <h2 id="attempts-title" className="font-semibold">
            {t('attemptsTitle')}
          </h2>
          {best !== null ? (
            <p className="flex flex-col items-end">
              <span className="text-xs text-text-muted">{t('bestLabel')}</span>
              <span className="text-2xl leading-none font-bold tabular-nums">
                {t('scoreShort', { score: best })}
              </span>
            </p>
          ) : null}
        </div>
        {best !== null ? (
          <div className="flex flex-col gap-1.5">
            <div className="relative h-1.5 rounded-full bg-surface-muted">
              <div
                className={cn(
                  'absolute inset-y-0 left-0 rounded-full',
                  best >= passMark ? 'bg-success' : 'bg-primary',
                )}
                style={{ width: `${String(Math.min(100, best))}%` }}
              />
              <span
                aria-hidden="true"
                className="absolute -top-1 h-3.5 w-0.5 rounded-full bg-text"
                style={{ left: `${String(passMark)}%` }}
              />
            </div>
            <p className="text-right text-xs text-text-muted">
              {t('passMarkShort', { percent: passMark })}
            </p>
          </div>
        ) : null}
      </div>

      {history.length === 0 ? (
        <p className="border-t border-border px-5 py-4 text-sm text-text-muted">
          {t('noAttempts')}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border border-t border-border">
          {history.map((attempt) => {
            const score = Math.round(attempt.scorePercent ?? 0);
            const when = attempt.submittedAt ?? attempt.startedAt;
            return (
              <li key={attempt.id} className="flex items-center gap-3 px-5 py-3.5">
                <span
                  className={cn(
                    'flex size-11 shrink-0 items-center justify-center rounded-control text-sm font-bold tabular-nums',
                    attempt.isOpen
                      ? 'bg-surface-muted text-text-muted'
                      : attempt.passed
                        ? 'bg-success-soft text-success'
                        : 'bg-surface-muted text-text',
                  )}
                >
                  {attempt.isOpen ? '…' : t('scoreShort', { score })}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {t('attemptRow', { number: attempt.attemptNumber })}
                  </p>
                  <p className="text-sm text-text-muted">
                    <time dateTime={when}>
                      {format.dateTime(new Date(when), {
                        day: 'numeric',
                        month: 'short',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </time>
                  </p>
                </div>
                {attempt.isOpen ? (
                  <span className="text-right text-sm text-text-muted">{t('attemptOpen')}</span>
                ) : (
                  <div className="flex flex-col items-end gap-1">
                    <Badge tone={attempt.passed ? 'success' : 'neutral'} className="text-xs">
                      {attempt.passed ? t('passed') : t('attemptNotPassed')}
                    </Badge>
                    <Link
                      href={routes.attemptResult(attempt.id)}
                      className="text-sm font-semibold text-primary hover:underline"
                    >
                      {t('viewResult')}
                    </Link>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
