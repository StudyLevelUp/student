'use client';

import { Badge } from '@/ui/components/badge';
import { ProgressBar } from '@/ui/components/progress-bar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { cn } from '@/ui/lib/utils';
import { CircleCheck, CircleX, ClipboardCheck, PlayCircle, RotateCcw, Target } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Chalkboard } from './chalkboard';

const STEPS = ['watch', 'practise', 'track'] as const;
type Step = (typeof STEPS)[number];

const OPTIONS = ['1.5 N', '5 N', '6 N', '9 N'] as const;
const CORRECT = 2;
const LETTERS = ['A', 'B', 'C', 'D'] as const;

function WatchDemo() {
  const t = useTranslations('landing.how.demo');
  const lessons = ['lesson1', 'lesson2', 'lesson3', 'lesson4'] as const;
  return (
    <div className="grid gap-0 md:grid-cols-[1.45fr_1fr]">
      <div className="flex flex-col bg-stage">
        <div className="relative aspect-video">
          <Chalkboard />
          <span className="absolute inset-0 m-auto flex size-14 items-center justify-center rounded-full bg-black/40 text-white">
            <PlayCircle aria-hidden="true" className="size-8" />
          </span>
        </div>
        <div className="flex items-center gap-3 px-4 py-3 text-xs text-white/75">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
            <div className="h-full w-[45%] rounded-full bg-accent" />
          </div>
          <span data-numeric>{t('time')}</span>
        </div>
      </div>
      <ol className="flex flex-col gap-0.5 p-3 text-sm">
        {lessons.map((lesson, index) => {
          const current = index === 2;
          return (
            <li
              key={lesson}
              className={cn(
                'flex items-start gap-2.5 rounded-control px-2.5 py-2',
                current && 'bg-primary-soft font-semibold text-primary-hover',
              )}
            >
              {index < 2 ? (
                <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
              ) : (
                <PlayCircle
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 size-4 shrink-0',
                    current ? 'text-primary' : 'text-text-muted',
                  )}
                />
              )}
              <span>
                {t(lesson)}
                {current ? <span className="sr-only"> ({t('nowPlaying')})</span> : null}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function PractiseDemo() {
  const t = useTranslations('landing.how.demo');
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const right = picked === CORRECT;

  return (
    <div className="flex flex-col gap-4 p-5 md:p-6">
      <p className="text-sm text-text-muted" data-numeric>
        {t('questionOf')}
      </p>
      <p className="text-lg leading-relaxed font-semibold">{t('question')}</p>
      <ul className="grid gap-2 sm:grid-cols-2" aria-label={t('pick')}>
        {OPTIONS.map((option, index) => {
          const isPicked = picked === index;
          const isCorrect = answered && index === CORRECT;
          return (
            <li key={option}>
              <button
                type="button"
                aria-pressed={isPicked}
                disabled={answered}
                onClick={() => {
                  setPicked(index);
                }}
                className={cn(
                  'flex min-h-12 w-full items-center gap-3 rounded-control border px-3 text-left transition-colors disabled:cursor-default',
                  !answered &&
                    'border-border bg-surface hover:border-primary hover:bg-primary-soft',
                  answered && !isCorrect && !isPicked && 'border-border bg-surface opacity-60',
                  isCorrect && 'border-success bg-success-soft',
                  isPicked && !right && 'border-danger bg-danger-soft',
                )}
              >
                <span
                  className={cn(
                    'inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold',
                    isCorrect
                      ? 'border-success bg-success text-on-primary'
                      : isPicked
                        ? 'border-danger bg-danger text-on-primary'
                        : 'border-border-strong text-text-muted',
                  )}
                >
                  {LETTERS[index]}
                </span>
                <span className="font-medium" data-numeric>
                  {option}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite" className="min-h-[4.5rem]">
        {answered ? (
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-control bg-surface-muted p-3">
            <div className="flex items-start gap-2.5">
              {right ? (
                <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
              ) : (
                <CircleX aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-danger" />
              )}
              <div>
                <p className={cn('font-semibold', right ? 'text-success' : 'text-danger')}>
                  {right ? t('correct') : t('wrong')}
                </p>
                <p className="font-medium" data-numeric>
                  {t('explanation')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setPicked(null);
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-control px-3 text-sm font-semibold text-primary hover:bg-primary-soft"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              {t('tryAgain')}
            </button>
          </div>
        ) : (
          <p className="pt-2 text-sm text-text-muted">{t('pick')}</p>
        )}
      </div>
    </div>
  );
}

function TrackDemo() {
  const t = useTranslations('landing.how.demo');
  const units = [
    { key: 'unit1', value: 100 },
    { key: 'unit2', value: 60 },
    { key: 'unit3', value: 0 },
  ] as const;
  return (
    <div className="flex flex-col gap-5 p-5 md:p-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-semibold">{t('courseProgress')}</p>
          <p className="text-2xl font-bold" data-numeric>
            68%
          </p>
        </div>
        <ProgressBar value={68} label={t('courseProgress')} className="h-2.5" />
      </div>
      <ul className="flex flex-col gap-3 border-t border-border pt-4">
        {units.map((unit) => (
          <li key={unit.key} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5">
            <span className="text-sm">{t(unit.key)}</span>
            <span className="text-sm text-text-muted" data-numeric>
              {unit.value}%
            </span>
            <ProgressBar value={unit.value} label={t(unit.key)} className="col-span-2 h-1.5" />
          </li>
        ))}
      </ul>
      <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
        <div className="flex items-start gap-2.5">
          <ClipboardCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
          <div className="text-sm">
            <p className="text-text-muted">{t('quiz')}</p>
            <p className="font-semibold text-success">{t('quizPassed')}</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <Target aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
          <div className="text-sm">
            <p className="text-text-muted">{t('revise')}</p>
            <p className="font-semibold">{t('reviseTopic')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

const DEMOS: Record<Step, () => React.JSX.Element> = {
  watch: WatchDemo,
  practise: PractiseDemo,
  track: TrackDemo,
};

/**
 * Watch, practise, track: each step opens a working sample of that part of
 * Uniwings. The practise sample is a real question the visitor can answer.
 */
export function HowItWorks() {
  const t = useTranslations('landing.how');
  const [step, setStep] = useState<Step>('practise');

  return (
    <section
      aria-labelledby="how-title"
      className="mx-auto max-w-[1200px] px-4 py-16 md:px-6 md:py-24"
    >
      <div className="motion-reveal flex max-w-2xl flex-col gap-3">
        <h2
          id="how-title"
          className="scroll-mt-24 text-3xl font-semibold tracking-[-0.025em] md:text-[2.125rem]"
        >
          {t('title')}
        </h2>
        <p className="text-lg text-text-muted">{t('lead')}</p>
      </div>

      <Tabs
        value={step}
        onValueChange={(value) => {
          setStep(value as Step);
        }}
        orientation="vertical"
        className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-10"
      >
        <TabsList
          aria-label={t('stepsLabel')}
          className="flex-col gap-2 overflow-visible border-b-0"
        >
          {STEPS.map((name, index) => (
            <TabsTrigger
              key={name}
              value={name}
              className="group mb-0 flex min-h-0 w-full shrink items-start gap-4 rounded-card border border-border bg-surface p-4 text-left whitespace-normal text-text transition-[border-color,box-shadow] hover:border-border-strong data-[state=active]:border-primary data-[state=active]:bg-primary-soft/60 data-[state=active]:text-text data-[state=active]:shadow-[0_0_0_1px_var(--color-primary)]"
            >
              <span
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-sm font-bold text-text-muted group-data-[state=active]:bg-primary group-data-[state=active]:text-on-primary"
                data-numeric
              >
                {index + 1}
              </span>
              <span className="flex flex-col gap-1">
                <span className="font-semibold">{t(`${name}.title`)}</span>
                <span className="text-sm leading-relaxed font-normal text-text-muted">
                  {t(`${name}.text`)}
                </span>
              </span>
            </TabsTrigger>
          ))}
        </TabsList>

        {STEPS.map((name) => {
          const Demo = DEMOS[name];
          return (
            <TabsContent key={name} value={name} className="pt-0">
              <div className="overflow-hidden rounded-card border border-border bg-surface shadow-raised">
                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                  <p className="truncate text-sm font-semibold">
                    {name === 'track' ? t('demo.progressTitle') : t('demo.course')}
                  </p>
                  <Badge>{t('sample')}</Badge>
                </div>
                <Demo />
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </section>
  );
}
