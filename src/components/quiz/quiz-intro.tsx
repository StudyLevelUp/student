'use client';

import { isApiError } from '@/api/core';
import type { AttemptHistoryItemDto } from '@/api/quizzes';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { useTranslations } from 'next-intl';
import { BackLink } from '@/components/common/page';
import { routes } from '@/lib/routes';
import {
  useCourseOutline,
  useQuizAttempts,
  useQuizOverview,
  useStartAttempt,
} from './quiz-queries';
import { useDateFormat } from '@/lib/use-date-format';

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <li className="flex min-w-0 flex-col">
      <span className="text-xl leading-tight font-semibold tracking-[-0.02em] md:text-[1.625rem]">
        {value}
      </span>
      <span className="text-sm text-text-muted">{label}</span>
    </li>
  );
}

const partTitle = 'text-[1.0625rem] leading-snug font-semibold';

/** Quiz start screen (S-QZ-01, S-QZ-05, S-QZ-11, S-QZ-13). */
export function QuizIntro({ courseId, quizId }: { courseId: string; quizId: string }) {
  const t = useTranslations('quiz');
  const tp = useTranslations('player');
  const tc = useTranslations('common');
  const overview = useQuizOverview(quizId);
  const attempts = useQuizAttempts(quizId);
  const outline = useCourseOutline(courseId);
  const start = useStartAttempt(quizId);

  if (overview.isPending) {
    return (
      <div
        className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_21.25rem]"
        role="status"
        aria-label={tc('loading')}
      >
        <Skeleton className="h-80 w-full rounded-card" />
        <Skeleton className="h-56 w-full rounded-card" />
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
  const best = quiz.bestScorePercent === null ? null : Math.round(quiz.bestScorePercent);
  const minutes = quiz.timeLimitSeconds ? Math.ceil(quiz.timeLimitSeconds / 60) : null;
  const startLabel = resume
    ? t('resume')
    : quiz.attemptCount > 0
      ? t('startAttempt', { number: quiz.attemptCount + 1 })
      : t('start');
  const rules = [
    minutes === null ? null : t('ruleTimer', { minutes }),
    t('rule2'),
    t('rule3'),
  ].filter((rule) => rule !== null);

  return (
    <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_21.25rem]">
      <div className="flex min-w-0 flex-col gap-7">
        <header className="flex flex-col gap-1">
          <BackLink
            href={routes.courseProgress(courseId)}
            label={outline.data?.title ?? t('backToCourse')}
          />
          <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] md:text-4xl">
            {quiz.title}
          </h1>
          <p className="text-ui text-text-muted">
            {quiz.isRequired ? t('required') : t('practice')}
          </p>
        </header>

        <ul className="grid grid-cols-3 gap-4 border-y border-border py-5">
          <Fact
            value={String(quiz.questionCount)}
            label={t('factQuestions', { count: quiz.questionCount })}
          />
          <Fact value={t('scoreShort', { score: quiz.passMarkPercent })} label={t('factPass')} />
          <Fact
            value={minutes === null ? t('factNoLimit') : t('factMinutes', { minutes })}
            label={minutes === null ? t('factNoLimitText') : t('factTimeText')}
          />
        </ul>

        {quiz.instructions ? (
          <section aria-labelledby="teacher-title" className="flex flex-col gap-1.5">
            <h2 id="teacher-title" className={partTitle}>
              {t('fromTeacher')}
            </h2>
            <p className="text-ui whitespace-pre-line">{quiz.instructions}</p>
          </section>
        ) : null}

        <section aria-labelledby="rules-title" className="flex flex-col gap-1.5">
          <h2 id="rules-title" className={partTitle}>
            {t('instructions')}
          </h2>
          <ul className="flex list-disc flex-col gap-2 pl-4 text-ui">
            {rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>

        {quiz.questionCount === 0 ? (
          <p className="rounded-control bg-surface-muted px-4 py-3 text-ui">{t('empty')}</p>
        ) : (
          <div className="flex flex-col gap-2">
            <Button
              size="lg"
              variant="highlight"
              fullWidth="mobile"
              className="sm:self-start"
              loading={start.isPending}
              onClick={() => {
                start.mutate();
              }}
            >
              {startLabel}
            </Button>
            {resume ? <p className="text-sm text-text-muted">{t('resumeHint')}</p> : null}
          </div>
        )}
      </div>

      <AttemptsCard history={history} best={best} loading={attempts.isPending} />
    </div>
  );
}

function AttemptsCard({
  history,
  best,
  loading,
}: {
  history: readonly AttemptHistoryItemDto[];
  best: number | null;
  loading: boolean;
}) {
  const t = useTranslations('quiz');
  const formatDate = useDateFormat();

  if (loading) return <Skeleton className="h-48 w-full rounded-card" />;

  return (
    <section
      aria-labelledby="attempts-title"
      className="rounded-card border border-border bg-surface px-5 pt-5 pb-2"
    >
      <div className="flex items-baseline justify-between gap-3 pb-4">
        <h2 id="attempts-title" className={partTitle}>
          {t('attemptsTitle')}
        </h2>
        {best !== null ? <p className="text-sm">{t('best', { score: best })}</p> : null}
      </div>

      {history.length === 0 ? (
        <p className="border-t border-border py-4 text-sm text-text-muted">{t('noAttempts')}</p>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {history.map((attempt) => {
            const when = attempt.submittedAt ?? attempt.startedAt;
            return (
              <li key={attempt.id} className="flex items-center gap-4 py-4">
                <span className="w-14 shrink-0 text-xl font-semibold tracking-[-0.02em]">
                  {attempt.isOpen
                    ? ''
                    : t('scoreShort', { score: Math.round(attempt.scorePercent ?? 0) })}
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  <p>{t('attemptRow', { number: attempt.attemptNumber })}</p>
                  <p className="text-text-muted">
                    {attempt.isOpen
                      ? t('attemptOpen')
                      : attempt.passed
                        ? t('passed')
                        : t('attemptNotPassed')}
                    {', '}
                    <time dateTime={when}>
                      {formatDate(when, { day: 'numeric', month: 'long' })}
                    </time>
                  </p>
                </div>
                {attempt.isOpen ? null : (
                  <Link
                    href={routes.attemptResult(attempt.id)}
                    className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 hover:no-underline"
                  >
                    {t('viewResult')}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
