'use client';

import { cn } from '@/ui/lib/utils';
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

const OPTIONS = ['1.5 N', '5 N', '6 N', '9 N'] as const;
const LETTERS = ['A', 'B', 'C', 'D'] as const;
const CORRECT = 2;

/** A real exam-style question a visitor can answer, as it looks beside a lesson. */
export function ExamQuestion() {
  const t = useTranslations('landing.question');
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const right = picked === CORRECT;
  return (
    <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 md:p-5 md:pb-3">
      <h3 className="text-base leading-normal font-semibold">{t('text')}</h3>
      <div role="group" aria-label={t('answers')} className="grid grid-cols-2 gap-2">
        {OPTIONS.map((option, index) => (
          <button
            key={option}
            type="button"
            aria-pressed={picked === index}
            onClick={() => {
              setPicked(index);
            }}
            className={cn(
              'flex min-h-11 items-center gap-2 rounded-control border px-3 text-left text-ui font-medium transition-colors md:gap-3 md:px-3.5',
              answered && index === CORRECT
                ? 'border-text bg-highlight'
                : 'border-border-strong bg-surface hover:bg-surface-muted',
              picked === index && 'border-text',
            )}
          >
            <span className="w-4 font-mono text-sm">{LETTERS[index]}</span>
            <span data-numeric>{option}</span>
          </button>
        ))}
      </div>
      <div aria-live="polite" className="flex min-h-11 flex-wrap items-center gap-x-3 text-sm">
        {!answered ? (
          <p className="text-text-muted">{t('pick')}</p>
        ) : (
          <>
            {right ? (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-on-primary">
                <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
              </span>
            ) : null}
            <p className="flex-1">
              <strong className="font-semibold">{right ? t('correct') : t('wrong')}</strong>{' '}
              <span data-numeric>F = ma = 2 × 3 = 6 N</span>
            </p>
            {right ? null : (
              <button
                type="button"
                onClick={() => {
                  setPicked(null);
                }}
                className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 hover:no-underline"
              >
                {t('tryAgain')}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
