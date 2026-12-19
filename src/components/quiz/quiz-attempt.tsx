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
import { ProgressBar } from '@/ui/components/progress-bar';
import { Spinner } from '@/ui/components/spinner';
import { ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronLeft, ChevronRight, CloudOff, Grid3x3, Timer, X } from 'lucide-react';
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
  const unanswered = total - answeredCount;
  const isLast = index === total - 1;
  const clock = remaining === null ? null : splitClock(remaining);
  const exitHref = overview.data?.courseId
    ? routes.quiz(overview.data.courseId, attempt.quizId)
    : routes.myCourses;

  return (
    <div className="flex flex-1 flex-col pb-24">
      {/* Top bar */}
      <div className="sticky top-0 z-20 border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-2">
          <Button asChild variant="ghost" size="icon">
            <Link href={exitHref} aria-label={t('backToCourse')}>
              <X aria-hidden="true" className="size-5" />
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-text-muted">{attempt.quizTitle}</p>
            <p className="font-semibold">{t('questionOf', { number: index + 1, total })}</p>
          </div>
          <p aria-live="polite" className="text-sm whitespace-nowrap">
            {saveState.retrying ? (
              <span className="inline-flex items-center gap-1 text-warning">
                <CloudOff aria-hidden="true" className="size-4" />
                {t('retrying')}
              </span>
            ) : saveState.pending > 0 ? (
              <span className="text-text-muted">{t('saving')}</span>
            ) : saveState.touched ? (
              <span className="inline-flex items-center gap-1 text-success">
                <Check aria-hidden="true" className="size-4" />
                {t('saved')}
              </span>
            ) : null}
          </p>
          {clock ? (
            <p
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold tabular-nums',
                remaining !== null && remaining <= 60
                  ? 'bg-warning-soft text-warning'
                  : 'bg-surface-muted',
              )}
            >
              <Timer aria-hidden="true" className="size-4" />
              <span aria-hidden="true">
                {t('timeLeft', { time: `${clock.minutes}:${clock.seconds}` })}
              </span>
              <span className="sr-only">{t('timeLeftLabel', clock)}</span>
            </p>
          ) : null}
        </div>
        <ProgressBar
          value={(answeredCount / total) * 100}
          label={t('progressLabel')}
          className="h-1 rounded-none"
        />
      </div>

      {/* Question */}
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
        {question.questionText ? (
          <h1 className="text-lg leading-relaxed font-medium whitespace-pre-line md:text-xl">
            {question.questionText}
          </h1>
        ) : (
          <h1 className="sr-only">{t('questionOf', { number: index + 1, total })}</h1>
        )}
        {question.imageUrl ? (
          <ZoomableImage
            src={question.imageUrl}
            alt={question.questionText ?? t('questionImage', { number: index + 1 })}
            title={t('questionOf', { number: index + 1, total })}
            zoomLabel={t('zoomImage')}
          />
        ) : null}

        <QuizOptions
          name={`question-${question.id}`}
          options={question.options}
          selectedId={answers[question.id] ?? null}
          onSelect={select}
          disabled={submitting}
          label={t('questionOf', { number: index + 1, total })}
          optionLabel={(letter) => t('optionLabel', { letter })}
        />
        <p className="hidden text-sm text-text-muted md:block">{t('keyboardHint')}</p>
      </div>

      {/* Bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-3 py-2">
          <Button
            variant="outline"
            disabled={index === 0}
            onClick={() => {
              go(index - 1);
            }}
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
            <span className="hidden sm:inline">{t('previous')}</span>
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setNavigatorOpen(true);
            }}
          >
            <Grid3x3 aria-hidden="true" className="size-5" />
            {t('navigatorLegend', { answered: answeredCount, total })}
          </Button>
          {isLast ? (
            <Button
              loading={submitting}
              onClick={() => {
                setConfirmOpen(true);
              }}
            >
              {t('submit')}
            </Button>
          ) : (
            <Button
              onClick={() => {
                go(index + 1);
              }}
            >
              <span className="hidden sm:inline">{t('next')}</span>
              <ChevronRight aria-hidden="true" className="size-5" />
            </Button>
          )}
        </div>
      </div>

      {/* Navigator */}
      <Dialog open={navigatorOpen} onOpenChange={setNavigatorOpen}>
        <DialogContent closeLabel={t('keepGoing')}>
          <DialogTitle className="pr-10">{t('navigatorTitle')}</DialogTitle>
          <DialogDescription className="mt-1">
            {t('navigatorLegend', { answered: answeredCount, total })}
          </DialogDescription>
          <ol className="mt-4 grid grid-cols-5 gap-2">
            {questions.map((item, position) => {
              const done = Boolean(answers[item.id]);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={position === index ? 'step' : undefined}
                    aria-label={t('goToQuestion', {
                      number: position + 1,
                      state: done ? t('answered') : t('unanswered'),
                    })}
                    onClick={() => {
                      setNavigatorOpen(false);
                      go(position);
                    }}
                    className={cn(
                      'flex size-12 w-full items-center justify-center rounded-control border-2 font-semibold',
                      done
                        ? 'border-primary bg-primary-soft text-primary-hover'
                        : 'border-border bg-surface',
                      position === index && 'ring-2 ring-ring ring-offset-2',
                    )}
                  >
                    {position + 1}
                  </button>
                </li>
              );
            })}
          </ol>
          <DialogFooter>
            <Button
              onClick={() => {
                setNavigatorOpen(false);
                setConfirmOpen(true);
              }}
            >
              {t('submit')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Submit confirmation */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogTitle>{t('confirmTitle')}</DialogTitle>
          <DialogDescription className="mt-2">
            {unanswered > 0 ? t('confirmUnanswered', { count: unanswered }) : t('confirmAll')}
          </DialogDescription>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setConfirmOpen(false);
                const firstOpen = questions.findIndex((item) => !answers[item.id]);
                if (firstOpen !== -1) go(firstOpen);
              }}
            >
              {t('keepGoing')}
            </Button>
            <Button
              loading={submitting}
              onClick={() => {
                void submit(false);
              }}
            >
              {t('confirmSubmit')}
            </Button>
          </DialogFooter>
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
