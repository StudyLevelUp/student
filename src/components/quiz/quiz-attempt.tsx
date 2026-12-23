'use client';

import { isApiError } from '@/api/core';
import type { AttemptDto } from '@/api/quizzes';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/ui/components/dialog';
import { Spinner } from '@/ui/components/spinner';
import { ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  LayoutGrid,
  Send,
  Timer,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useEffectEvent, useState } from 'react';
import { ZoomableImage } from '@/components/common/zoomable-image';
import { AnswerQueue, type AnswerQueueState } from '@/lib/answer-queue';
import { OPTION_LETTERS, QuizOptions } from '@/shared/components/quiz-options';
import { splitClock } from '@/shared/lib/format';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { noRetryOnApiError, useQuizOverview } from './quiz-queries';
import { useQuizzesApi } from '@/api/quizzes';

const isClosed = (error: unknown) =>
  isApiError(error, 'QUIZ_ATTEMPT_ALREADY_SUBMITTED') || isApiError(error, 'QUIZ_ATTEMPT_EXPIRED');

/** Loads the attempt; a submitted attempt goes to its result. */
export function QuizAttempt({ attemptId }: { attemptId: string }) {
  const t = useTranslations('quiz');
  const tc = useTranslations('common');
  const quizzes = useQuizzesApi();
  const router = useRouter();
  const attempt = useQuery({
    queryKey: queryKeys.attempt(attemptId),
    queryFn: () => quizzes.attempt(attemptId),
    // Answers on screen are the truth while the attempt is open.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: noRetryOnApiError,
  });
  const submitted = isApiError(attempt.error, 'QUIZ_ATTEMPT_ALREADY_SUBMITTED');

  useEffect(() => {
    if (submitted) router.replace(routes.attemptResult(attemptId));
  }, [submitted, router, attemptId]);

  if (attempt.data) return <AttemptRunner key={attemptId} attempt={attempt.data} />;
  if (attempt.isError && !submitted) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10">
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void attempt.refetch()}>{tc('retry')}</Button>}
        />
      </div>
    );
  }
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-3 py-24">
      <Spinner className="size-8 text-primary" />
      <span className="text-text-muted">{tc('loading')}</span>
    </div>
  );
}

function initialIndex(attempt: AttemptDto, requested: string | null): number {
  const fromUrl = Number(requested);
  if (Number.isInteger(fromUrl) && fromUrl >= 1 && fromUrl <= attempt.questions.length) {
    return fromUrl - 1;
  }
  const firstOpen = attempt.questions.findIndex((question) => !question.selectedOptionId);
  return firstOpen === -1 ? 0 : firstOpen;
}

function AttemptRunner({ attempt }: { attempt: AttemptDto }) {
  const t = useTranslations('quiz');
  const quizzes = useQuizzesApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const searchParams = useSearchParams();
  const overview = useQuizOverview(attempt.quizId);
  const questions = attempt.questions;
  const total = questions.length;

  const [index, setIndex] = useState(() => initialIndex(attempt, searchParams.get('q')));
  const [answers, setAnswers] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(
      questions.map((question) => [question.id, question.selectedOptionId ?? null]),
    ),
  );
  const [saveState, setSaveState] = useState<AnswerQueueState & { touched: boolean }>({
    pending: 0,
    retrying: false,
    touched: false,
  });
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Server time: the deadline is now + what the server says is left.
  const [deadline] = useState(() =>
    attempt.remainingSeconds === null ? null : Date.now() + attempt.remainingSeconds * 1000,
  );
  const [now, setNow] = useState(() => Date.now());

  const [fatalError, setFatalError] = useState<unknown>(null);
  const [queue] = useState(
    () =>
      new AnswerQueue({
        save: async (questionId, optionId) => {
          await quizzes.saveAnswer(attempt.id, questionId, optionId);
        },
        onChange: (state) => {
          setSaveState({ ...state, touched: true });
        },
        isFatal: (error) =>
          isClosed(error) || (isApiError(error) && error.status < 500 && error.status !== 429),
        onFatal: setFatalError,
      }),
  );
  useEffect(() => {
    queue.activate();
    return () => {
      queue.dispose();
    };
  }, [queue]);

  const submit = async (auto: boolean) => {
    if (submitting) return;
    setSubmitting(true);
    setConfirmOpen(false);
    try {
      // Every answer must be saved first; a closed attempt has nothing left to save.
      await queue.flush().catch((error: unknown) => {
        if (!isClosed(error)) throw error;
      });
      await quizzes.submit(attempt.id);
      if (auto) toast.info(t('timeUp'));
      queryClient.removeQueries({ queryKey: queryKeys.attempt(attempt.id) });
      await Promise.all(
        [
          queryKeys.quiz(attempt.quizId),
          queryKeys.quizAttempts(attempt.quizId),
          ['outline'],
          ['course-progress'],
          ['weak-areas'],
          ['my-courses'],
          ['my-review'],
        ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
      router.replace(routes.attemptResult(attempt.id));
    } catch (error) {
      toast.error(errorMessage(error));
      setSubmitting(false);
    }
  };
  // The queue reports an attempt closed by the server (time up, other tab): submit it.
  const onFatal = useEffectEvent((error: unknown) => {
    if (isClosed(error)) void submit(true);
    else toast.error(errorMessage(error));
  });
  useEffect(() => {
    if (fatalError === null) return;
    const timer = window.setTimeout(() => {
      onFatal(fatalError);
    }, 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [fatalError]);
  const onTimeUp = useEffectEvent(() => {
    void submit(true);
  });

  // Timer (S-QZ-13): tick every second, submit at zero.
  const remaining = deadline === null ? null : Math.max(0, Math.ceil((deadline - now) / 1000));
  useEffect(() => {
    if (deadline === null) return;
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [deadline]);
  useEffect(() => {
    if (remaining !== 0) return;
    const timer = window.setTimeout(onTimeUp, 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [remaining]);

  const go = (next: number) => {
    const clamped = Math.min(total - 1, Math.max(0, next));
    setIndex(clamped);
    // A refresh comes back to the same question.
    window.history.replaceState(null, '', `?q=${String(clamped + 1)}`);
    window.scrollTo({ top: 0 });
  };

  const question = questions[index];
  const select = (optionId: string) => {
    if (!question || submitting) return;
    setAnswers((current) => ({ ...current, [question.id]: optionId }));
    queue.enqueue(question.id, optionId);
  };

  // Keyboard (§8.7): 1-5 / A-E choose, arrows move.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (navigatorOpen || confirmOpen || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input:not([type=radio]), textarea, select, [contenteditable]')) return;
      if (!question) return;
      const key = event.key.toUpperCase();
      const position = /^[1-5]$/.test(key) ? Number(key) - 1 : OPTION_LETTERS.indexOf(key);
      const option = position >= 0 ? question.options[position] : undefined;
      if (option) {
        event.preventDefault();
        setAnswers((current) => ({ ...current, [question.id]: option.id }));
        queue.enqueue(question.id, option.id);
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        // Left/right move between questions (also from an option, where the
        // browser would otherwise change the answer); up/down still move
        // between options.
        event.preventDefault();
        go(index + (event.key === 'ArrowRight' ? 1 : -1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  });

  if (!question) return null;
  const answeredCount = questions.filter((item) => answers[item.id]).length;
  const unansweredNumbers = questions.flatMap((item, position) =>
    answers[item.id] ? [] : [position + 1],
  );
  const unanswered = unansweredNumbers.length;
  const isLast = index === total - 1;
  const clock = remaining === null ? null : splitClock(remaining);
  const lowTime = remaining !== null && remaining <= 60;
  const exitHref = overview.data?.courseId
    ? routes.quiz(overview.data.courseId, attempt.quizId)
    : routes.myCourses;
  const questionTitle = t('questionOf', { number: index + 1, total });
  const answeredLabel = t('navigatorLegend', { answered: answeredCount, total });

  const saveStatus = saveState.retrying ? (
    <span className="inline-flex items-center gap-1 text-warning">
      <CloudOff aria-hidden="true" className="size-4" />
      {t('retrying')}
    </span>
  ) : saveState.pending > 0 ? (
    <span className="text-text-muted">{t('saving')}</span>
  ) : saveState.touched ? (
    <span className="inline-flex items-center gap-1 text-success">
      <Check aria-hidden="true" className="size-4" />
      <span className="hidden sm:inline">{t('saved')}</span>
      <span className="sr-only sm:hidden">{t('saved')}</span>
    </span>
  ) : null;

  const grid = (onPick?: () => void) => (
    <QuestionGrid
      questions={questions}
      answers={answers}
      current={index}
      onPick={(position) => {
        onPick?.();
        go(position);
      }}
    />
  );

  const openSubmit = () => {
    setNavigatorOpen(false);
    setConfirmOpen(true);
  };

  return (
    <div className="flex flex-1 flex-col pb-24">
      {/* Top bar */}
      <div className="sticky top-0 z-20 border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 md:h-16 md:gap-3 md:px-6">
          <Button asChild variant="ghost" size="icon">
            <Link href={exitHref} aria-label={t('leave')} title={t('leave')}>
              <X aria-hidden="true" className="size-5" />
            </Link>
          </Button>
          <span aria-hidden="true" className="hidden h-6 w-px bg-border md:block" />
          <div className="flex min-w-0 flex-1 flex-col md:flex-row md:items-baseline md:gap-3">
            <p className="font-semibold md:hidden">{questionTitle}</p>
            <p className="truncate text-xs text-text-muted md:text-base md:font-semibold md:text-text">
              {attempt.quizTitle}
            </p>
            <p className="hidden shrink-0 text-sm text-text-muted md:block">{answeredLabel}</p>
          </div>
          <p aria-live="polite" className="text-sm font-medium whitespace-nowrap">
            {saveStatus}
          </p>
          {clock ? (
            <p
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold tabular-nums',
                lowTime ? 'bg-warning-soft text-warning' : 'bg-surface-muted',
              )}
            >
              <Timer aria-hidden="true" className="size-4" />
              <span aria-hidden="true" className="hidden sm:inline">
                {t('timeLeft', { time: `${clock.minutes}:${clock.seconds}` })}
              </span>
              <span aria-hidden="true" className="sm:hidden">
                {`${clock.minutes}:${clock.seconds}`}
              </span>
              <span className="sr-only">{t('timeLeftLabel', clock)}</span>
            </p>
          ) : null}
        </div>
        <div className="mx-auto max-w-6xl px-3 pb-2 md:px-6">
          <ol
            aria-label={`${t('progressLabel')}: ${answeredLabel}`}
            className="flex gap-[3px] md:gap-1"
          >
            {questions.map((item, position) => (
              <li
                key={item.id}
                aria-hidden="true"
                className={cn(
                  'h-1 flex-1 rounded-full transition-colors duration-150 ease-calm',
                  position === index
                    ? answers[item.id]
                      ? 'bg-primary ring-1 ring-primary ring-offset-1 ring-offset-surface'
                      : 'bg-surface ring-1 ring-primary'
                    : answers[item.id]
                      ? 'bg-primary'
                      : 'bg-surface-muted',
                )}
              />
            ))}
          </ol>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-6xl items-start gap-8 px-4 py-6 md:px-6 md:py-9 lg:grid-cols-[minmax(0,1fr)_18.5rem]">
        {/* Question */}
        <div className="flex min-w-0 flex-col gap-5">
          <p className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
            {t('questionEyebrow', { number: index + 1 })}
          </p>
          {question.questionText ? (
            <h1 className="-mt-2 text-xl leading-relaxed font-semibold whitespace-pre-line md:text-2xl md:leading-relaxed">
              {question.questionText}
            </h1>
          ) : (
            <h1 className="sr-only">{questionTitle}</h1>
          )}
          {question.imageUrl ? (
            <ZoomableImage
              src={question.imageUrl}
              alt={question.questionText ?? t('questionImage', { number: index + 1 })}
              title={questionTitle}
              zoomLabel={t('zoomImage')}
            />
          ) : null}

          <QuizOptions
            name={`question-${question.id}`}
            options={question.options}
            selectedId={answers[question.id] ?? null}
            onSelect={select}
            disabled={submitting}
            label={questionTitle}
            optionLabel={(letter) => t('optionLabel', { letter })}
          />
        </div>

        {/* Question list (laptop) */}
        <aside
          aria-labelledby="questions-title"
          className="hidden flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-soft lg:sticky lg:top-24 lg:flex"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="questions-title" className="font-semibold">
              {t('navigator')}
            </h2>
            <p className="text-sm text-text-muted">{answeredLabel}</p>
          </div>
          {grid()}
          <GridLegend />
          <Button variant="outline" fullWidth loading={submitting} onClick={openSubmit}>
            {t('submitQuiz')}
          </Button>
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-text-muted">
            <Key>A</Key>–<Key>E</Key>
            <span className="mr-1">{t('keyChoose')}</span>
            <Key>←</Key>
            <Key>→</Key>
            <span>{t('keyMove')}</span>
          </p>
        </aside>
      </div>

      {/* Bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 md:px-6 md:py-3">
          <Button
            variant="outline"
            disabled={index === 0}
            aria-label={t('previous')}
            onClick={() => {
              go(index - 1);
            }}
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
            <span className="hidden sm:inline">{t('previous')}</span>
          </Button>
          <Button
            variant="outline"
            className="flex-1 sm:flex-none lg:hidden"
            onClick={() => {
              setNavigatorOpen(true);
            }}
          >
            <LayoutGrid aria-hidden="true" className="size-4" />
            <span className="tabular-nums">{`${String(answeredCount)} / ${String(total)}`}</span>
            <span className="sr-only">{answeredLabel}</span>
          </Button>
          <p className="hidden text-sm text-text-muted lg:block">{questionTitle}</p>
          {isLast ? (
            <Button className="flex-1 sm:flex-none" loading={submitting} onClick={openSubmit}>
              {t('submitQuiz')}
            </Button>
          ) : (
            <Button
              className="flex-1 sm:flex-none"
              onClick={() => {
                go(index + 1);
              }}
            >
              <span className="lg:hidden">{t('next')}</span>
              <span className="hidden lg:inline">{t('nextQuestion')}</span>
              <ChevronRight aria-hidden="true" className="size-5" />
            </Button>
          )}
        </div>
      </div>

      {/* Navigator (phone, tablet) */}
      <Dialog open={navigatorOpen} onOpenChange={setNavigatorOpen}>
        <DialogContent closeLabel={t('keepGoing')}>
          <DialogTitle className="pr-10">{t('navigatorTitle')}</DialogTitle>
          <DialogDescription className="mt-1">{answeredLabel}</DialogDescription>
          <div className="mt-5 flex flex-col gap-4">
            {grid(() => {
              setNavigatorOpen(false);
            })}
            <GridLegend />
          </div>
          <DialogFooter>
            <Button onClick={openSubmit}>{t('submitQuiz')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Submit confirmation */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-lg">
          <div className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-control',
                unanswered > 0 ? 'bg-warning-soft text-warning' : 'bg-primary-soft text-primary',
              )}
            >
              {unanswered > 0 ? <TriangleAlert className="size-5" /> : <Send className="size-5" />}
            </span>
            <div className="flex flex-col gap-1">
              <DialogTitle>
                {unanswered > 0 ? t('confirmTitleOpen', { count: unanswered }) : t('confirmTitle')}
              </DialogTitle>
              <DialogDescription>
                {unanswered > 0 ? t('confirmUnansweredText') : t('confirmAll')}
              </DialogDescription>
            </div>
          </div>
          {unanswered > 0 ? (
            <div className="mt-5 rounded-control bg-surface-muted p-3">
              <p className="text-sm text-text-muted">{t('notAnsweredList')}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {unansweredNumbers.map((number) => (
                  <li key={number}>
                    <button
                      type="button"
                      aria-label={t('goToQuestion', { number, state: t('unanswered') })}
                      onClick={() => {
                        setConfirmOpen(false);
                        go(number - 1);
                      }}
                      className="flex size-10 items-center justify-center rounded-control border border-border bg-surface text-sm font-semibold tabular-nums hover:border-primary hover:text-primary"
                    >
                      {number}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="-mx-6 mt-6 -mb-6 flex flex-col-reverse gap-3 border-t border-border bg-background px-6 py-4 sm:flex-row sm:justify-end">
            <Button
              variant="ghost"
              onClick={() => {
                setConfirmOpen(false);
                const first = unansweredNumbers[0];
                if (first !== undefined) go(first - 1);
              }}
            >
              {unansweredNumbers[0] !== undefined
                ? t('goToNumber', { number: unansweredNumbers[0] })
                : t('keepGoing')}
            </Button>
            <Button
              loading={submitting}
              onClick={() => {
                void submit(false);
              }}
            >
              {unanswered > 0 ? t('submitAnyway') : t('confirmSubmit')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {submitting ? (
        <div
          role="status"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-background/80"
        >
          <Spinner className="size-8 text-primary" />
          {t('submitting')}
        </div>
      ) : null}
    </div>
  );
}

function Key({ children }: { children: string }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-b-2 border-border-strong bg-surface px-1.5 font-sans text-xs font-medium text-text">
      {children}
    </kbd>
  );
}

/** Numbered buttons, one per question: answered, not yet, this one. */
function QuestionGrid({
  questions,
  answers,
  current,
  onPick,
}: {
  questions: AttemptDto['questions'];
  answers: Record<string, string | null>;
  current: number;
  onPick: (position: number) => void;
}) {
  const t = useTranslations('quiz');
  return (
    <ol className="grid grid-cols-5 gap-2">
      {questions.map((item, position) => {
        const done = Boolean(answers[item.id]);
        const here = position === current;
        return (
          <li key={item.id}>
            <button
              type="button"
              aria-current={here ? 'step' : undefined}
              aria-label={t('goToQuestion', {
                number: position + 1,
                state: done ? t('answered') : t('unanswered'),
              })}
              onClick={() => {
                onPick(position);
              }}
              className={cn(
                'flex h-11 w-full items-center justify-center rounded-control border text-sm font-semibold tabular-nums transition-colors duration-150 ease-calm',
                done
                  ? 'border-primary bg-primary text-on-primary hover:bg-primary-hover'
                  : 'border-border bg-surface text-text hover:border-border-strong',
                here &&
                  (done
                    ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface'
                    : 'border-primary text-primary shadow-[inset_0_0_0_1px_var(--color-primary)]'),
              )}
            >
              {position + 1}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function GridLegend() {
  const t = useTranslations('quiz');
  return (
    <p aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-[3px] bg-primary" />
        {t('legendAnswered')}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-[3px] border border-border-strong bg-surface" />
        {t('legendOpen')}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-[3px] border-2 border-primary bg-surface" />
        {t('legendCurrent')}
      </span>
    </p>
  );
}
