import { cn } from '@/ui/lib/utils';
import { Check, ListChecks, Pause, Play } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

const OPTIONS = ['1.5 N', '5 N', '6 N', '9 N'] as const;
const CORRECT = 2;
const LESSONS = [
  { key: 'lesson1', time: '9:40' },
  { key: 'lesson2', time: '11:05' },
  { key: 'lesson3', time: '28:00' },
  { key: 'lesson4', time: '14:20' },
] as const;
const CURRENT = 2;

/**
 * A still picture of the lesson screen: the video, the past-paper question
 * that appears beside it, and the course outline. Decorative: screen readers
 * get one description instead of the parts.
 */
export async function ProductPreview() {
  const t = await getTranslations('landing');

  return (
    <figure className="motion-lesson m-0">
      <figcaption className="sr-only">{t('preview.label')}</figcaption>
      <div
        aria-hidden="true"
        className="rounded-[18px] border border-border bg-background p-2 shadow-[0_30px_60px_-30px_rgb(11_18_32/0.28)] md:p-2.5"
      >
        <div className="overflow-hidden rounded-card border border-border bg-surface text-left">
          <div className="flex items-center gap-3 border-b border-border px-4 py-2.5 text-[13px] text-text-muted">
            <span className="font-semibold text-text">{t('preview.course')}</span>
            <span className="hidden sm:inline">/</span>
            <span className="hidden truncate sm:inline">{t('how.demo.lesson3')}</span>
            <span className="ml-auto hidden gap-2 md:flex">
              <span className="rounded-chip border border-border px-2.5 py-0.5">
                {t('preview.focus')}
              </span>
              <span className="rounded-chip bg-primary px-2.5 py-0.5 text-on-primary">
                {t('preview.complete')}
              </span>
            </span>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-3.5 p-3 md:p-4">
              <div className="relative aspect-video overflow-hidden rounded-[10px] bg-stage">
                <svg viewBox="0 0 640 360" className="absolute inset-0 size-full">
                  <text
                    x="48"
                    y="64"
                    fill="#FFFFFF"
                    fillOpacity="0.9"
                    fontSize="24"
                    fontWeight="600"
                  >
                    F = m a
                  </text>
                  <line
                    x1="80"
                    y1="260"
                    x2="560"
                    y2="260"
                    stroke="#FFFFFF"
                    strokeOpacity="0.22"
                    strokeWidth="3"
                  />
                  <rect x="250" y="172" width="124" height="88" rx="8" fill="#DCE4FB" />
                  <text
                    x="312"
                    y="224"
                    textAnchor="middle"
                    fill="#0B1220"
                    fontSize="22"
                    fontWeight="700"
                  >
                    2 kg
                  </text>
                  <line x1="382" y1="216" x2="486" y2="216" stroke="#FFFFFF" strokeWidth="4" />
                  <path d="M486 204 L508 216 L486 228 Z" fill="#FFFFFF" />
                  <text x="444" y="196" textAnchor="middle" fill="#FFFFFF" fontSize="18">
                    6 N
                  </text>
                </svg>
                <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 px-3.5 py-2.5 text-xs text-white">
                  <Pause className="size-3.5 fill-white" />
                  <span className="relative h-1 flex-1 rounded-full bg-white/25">
                    <span className="motion-play absolute inset-y-0 left-0 w-[45%] rounded-full bg-white" />
                    <span className="absolute -top-[3px] left-[43%] h-2.5 w-[3px] rounded-sm bg-accent" />
                  </span>
                  <span data-numeric>{t('how.demo.time')}</span>
                </div>
              </div>

              <div className="motion-arrive flex flex-col gap-2.5 rounded-[10px] border border-border p-4">
                <div className="flex flex-wrap justify-between gap-3 text-[12.5px] text-text-muted">
                  <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-semibold text-accent-dark">
                    {t('preview.tag')}
                  </span>
                  <span data-numeric>{t('preview.appears')}</span>
                </div>
                <p className="text-[15px] leading-relaxed md:text-base">{t('how.demo.question')}</p>
                <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
                  {OPTIONS.map((option, index) => (
                    <span
                      key={option}
                      data-numeric
                      className={cn(
                        'relative flex items-center justify-between gap-1.5 rounded-control border border-border px-3 py-2',
                        index === CORRECT && 'font-semibold',
                      )}
                    >
                      {index === CORRECT ? (
                        // The answer is marked last, as the picture finishes "playing".
                        <span className="motion-confirm absolute -inset-px rounded-control border border-primary bg-primary-soft shadow-[inset_0_0_0_0.5px_var(--color-primary)]" />
                      ) : null}
                      <span className="relative">{option}</span>
                      {index === CORRECT ? (
                        <Check
                          className="motion-confirm relative size-4 text-primary"
                          strokeWidth={2.6}
                        />
                      ) : null}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="hidden min-w-0 flex-col gap-1 border-l border-border p-4 text-[13.5px] lg:flex">
              <div className="flex items-baseline justify-between px-1.5 pb-2">
                <strong className="text-sm font-semibold">{t('preview.content')}</strong>
                <span className="text-text-muted">{t('preview.progress')}</span>
              </div>
              <span className="mx-1.5 mb-2.5 h-1 rounded-full bg-surface-muted">
                <span className="block h-full w-1/2 rounded-full bg-primary" />
              </span>
              {LESSONS.map((lesson, index) => {
                const current = index === CURRENT;
                return (
                  <div
                    key={lesson.key}
                    className={cn(
                      'flex items-center gap-2.5 rounded-control px-2 py-2.5',
                      current ? 'bg-primary-soft font-semibold text-text' : 'text-text-muted',
                    )}
                  >
                    {index < CURRENT ? (
                      <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary">
                        <Check className="size-3 text-white" strokeWidth={3} />
                      </span>
                    ) : current ? (
                      <Play className="size-4 shrink-0 fill-primary text-primary" />
                    ) : (
                      <span className="size-4 shrink-0 rounded-full border-2 border-border-strong" />
                    )}
                    <span className="min-w-0 flex-1 truncate">{t(`how.demo.${lesson.key}`)}</span>
                    <span data-numeric className={current ? 'font-medium' : undefined}>
                      {lesson.time}
                    </span>
                  </div>
                );
              })}
              <div className="mt-1.5 flex items-center gap-2.5 border-t border-border px-2 pt-3.5 text-text-muted">
                <ListChecks className="size-4 shrink-0" />
                <span>{t('preview.quiz')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
