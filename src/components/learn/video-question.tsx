'use client';

import { Button } from '@/ui/components/button';
import { cn } from '@/ui/lib/utils';
import { Check, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef } from 'react';
import type { VideoQuestionState } from './use-video-questions';

type Mark = 'plain' | 'selected' | 'right' | 'wrong' | 'other';

const look = {
  /** Over the picture, inside the player. */
  dark: {
    muted: 'text-white/75',
    right: 'text-[#8fe0ac]',
    wrong: 'text-[#ffb09e]',
    outline: 'border-white/40 bg-transparent text-white hover:bg-white/10',
    quiet: 'text-white',
    option: {
      plain: 'border-white/30 hover:bg-white/10',
      selected: 'border-highlight bg-highlight/15',
      right: 'border-[#8fe0ac] bg-[#8fe0ac]/15',
      wrong: 'border-[#ffb09e] bg-[#ffb09e]/12',
      other: 'border-white/20 text-white/75',
    } satisfies Record<Mark, string>,
  },
  /** Under the picture, on phones. */
  light: {
    muted: 'text-text-muted',
    right: 'text-success',
    wrong: 'text-danger',
    outline: '',
    quiet: 'text-text',
    option: {
      plain: 'border-border-strong',
      selected: 'border-text bg-accent-soft',
      right: 'border-success bg-success-soft',
      wrong: 'border-danger bg-danger-soft',
      other: 'border-border text-text-muted',
    } satisfies Record<Mark, string>,
  },
} as const;

/** One question inside the video: first the answers, then the result and why. */
export function VideoQuestion({
  state,
  tone,
}: {
  state: VideoQuestionState;
  tone: keyof typeof look;
}) {
  const t = useTranslations('player.videoQuestion');
  const name = useId();
  const box = useRef<HTMLDivElement>(null);
  const { question, selected, left } = state;
  const { result } = question;
  const c = look[tone];
  const answered = result !== null;

  // Keyboard and screen readers go to the question, then to its result. Only
  // the one that is on screen: the other is not displayed.
  useEffect(() => {
    if (box.current?.offsetParent) box.current.focus({ preventScroll: tone === 'dark' });
  }, [question.id, answered, tone]);

  const markOf = (optionId: string): Mark => {
    if (!result) return optionId === selected ? 'selected' : 'plain';
    if (optionId === result.correctOptionId) return 'right';
    return optionId === result.selectedOptionId ? 'wrong' : 'other';
  };

  return (
    <div
      ref={box}
      tabIndex={-1}
      role="group"
      aria-label={t('label')}
      className={cn(
        'flex w-full flex-col gap-3.5 focus:outline-none',
        tone === 'dark' ? 'm-auto max-w-4xl' : 'px-4 py-5',
      )}
    >
      {result ? (
        <p
          role="status"
          className={cn(
            'flex items-center gap-2.5 text-xl font-semibold',
            result.isCorrect ? c.right : c.wrong,
          )}
        >
          {result.isCorrect ? (
            <Check aria-hidden="true" className="size-6 shrink-0" strokeWidth={3} />
          ) : (
            <X aria-hidden="true" className="size-6 shrink-0" strokeWidth={3} />
          )}
          {result.isCorrect ? t('correct') : t('wrong')}
        </p>
      ) : (
        <div className="flex min-h-8 items-center justify-between gap-4">
          <p className={cn('flex items-center gap-2 text-sm', c.muted)}>
            <span
              aria-hidden="true"
              className={cn(
                'size-2.5 rounded-full bg-highlight',
                tone === 'light' && 'ring-1 ring-text',
              )}
            />
            {t('numberOf', { number: state.number, total: state.total })}
          </p>
          {tone === 'dark' ? (
            <button
              type="button"
              onClick={state.proceed}
              className="-my-2 inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 hover:no-underline focus-visible:outline-white"
            >
              {t('skip')}
            </button>
          ) : null}
        </div>
      )}

      <p
        id={`${name}-text`}
        className={cn(
          'whitespace-pre-line',
          result ? cn('text-ui', c.muted) : 'text-lg leading-snug font-semibold md:text-xl',
        )}
      >
        {question.questionText}
      </p>

      <div
        role={result ? 'list' : 'radiogroup'}
        aria-labelledby={`${name}-text`}
        className="grid gap-2 sm:grid-cols-2"
      >
        {question.options.map((option) => {
          const mark = markOf(option.id);
          const row = cn(
            'flex min-h-12 items-center gap-3 rounded-control border px-3.5 py-2 text-left font-medium',
            c.option[mark],
          );
          if (result) {
            return (
              <div key={option.id} role="listitem" className={row}>
                <span className="min-w-0 flex-1">{option.optionText}</span>
                {mark === 'right' ? (
                  <span className={cn('flex shrink-0 items-center gap-2 text-sm', c.right)}>
                    {t('rightAnswer')}
                    <Check aria-hidden="true" className="size-4.5" strokeWidth={2.5} />
                  </span>
                ) : null}
                {mark === 'wrong' ? (
                  <span className={cn('flex shrink-0 items-center gap-2 text-sm', c.wrong)}>
                    {t('yourAnswer')}
                    <X aria-hidden="true" className="size-4.5" strokeWidth={2.5} />
                  </span>
                ) : null}
              </div>
            );
          }
          return (
            <label
              key={option.id}
              className={cn(
                row,
                'cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2',
                tone === 'dark' && 'has-focus-visible:outline-white',
              )}
            >
              <input
                type="radio"
                name={name}
                checked={option.id === selected}
                disabled={state.checking}
                onChange={() => {
                  state.select(option.id);
                }}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  'size-4.5 shrink-0 rounded-full border',
                  option.id === selected ? 'border-[6px] border-current' : 'border-current/50',
                )}
              />
              {option.optionText}
            </label>
          );
        })}
      </div>

      {result?.explanation ? (
        <p className="whitespace-pre-line">
          <span className={c.muted}>{t('why')}</span> {result.explanation}
        </p>
      ) : null}

      {result ? (
        <div className="flex flex-col gap-x-3 gap-y-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Button variant="highlight" onClick={state.proceed}>
            {t('continue')}
          </Button>
          <Button variant="outline" className={c.outline} onClick={state.watchAgain}>
            {t('watchAgain')}
          </Button>
          {left !== null ? (
            <span className={cn('text-sm max-sm:order-first max-sm:text-center', c.muted)}>
              {t('continuesIn', { seconds: left })}
            </span>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-1 sm:flex-row">
          <Button
            variant="highlight"
            disabled={selected === null}
            loading={state.checking}
            className={cn(
              tone === 'dark' &&
                'disabled:not-aria-busy:bg-white/15 disabled:not-aria-busy:text-white/75',
            )}
            onClick={state.check}
          >
            {t('check')}
          </Button>
          {tone === 'light' ? (
            <Button variant="ghost" onClick={state.proceed}>
              {t('skip')}
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** Over the picture; the time bar and the controls stay free under it. */
export function VideoQuestionOverlay({ state }: { state: VideoQuestionState }) {
  return (
    <div className="absolute inset-0 hidden bg-stage pb-17 group-data-fullscreen/player:flex md:flex">
      <div className="flex w-full overflow-y-auto px-5 pt-4 pb-2 lg:px-7">
        <VideoQuestion state={state} tone="dark" />
      </div>
    </div>
  );
}
