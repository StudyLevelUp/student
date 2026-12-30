import { cn } from '@/ui/lib/utils';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { ExamQuestion } from './exam-question';
import { heading, LessonFrame } from './parts';

function FeatureRow({
  title,
  text,
  visual,
  flip = false,
}: {
  title: string;
  text: string;
  visual: ReactNode;
  flip?: boolean;
}) {
  return (
    <section
      className={cn(
        'grid items-center gap-x-22 gap-y-7',
        flip ? 'lg:grid-cols-[1.35fr_1fr]' : 'lg:grid-cols-[1fr_1.35fr]',
      )}
    >
      <div className={cn('flex flex-col gap-3', flip && 'lg:order-2')}>
        <h2 className={heading}>{title}</h2>
        <p className="max-w-[44ch] text-base leading-relaxed text-text-muted md:text-[1.0625rem]">
          {text}
        </p>
      </div>
      <div className="motion-reveal min-w-0 rounded-card bg-surface-muted">{visual}</div>
    </section>
  );
}

const UNITS = [
  { key: 'unit1', done: 6, total: 6 },
  { key: 'unit2', done: 3, total: 6 },
  { key: 'unit3', done: 0, total: 7 },
] as const;

/** Three things a lesson site rarely has: the exam question, the next step, and your language. */
export async function FeatureRows() {
  const t = await getTranslations('landing.features');
  return (
    <>
      <FeatureRow
        title={t('questionTitle')}
        text={t('questionText')}
        visual={
          <div className="p-4 md:p-7">
            <div className="aspect-video w-[92%] overflow-hidden rounded-card md:w-[84%]">
              <LessonFrame label={t('frame')} />
            </div>
            <div className="relative -mt-8 ml-auto w-[96%] md:-mt-13 md:w-[74%] md:min-w-[17rem]">
              <ExamQuestion />
            </div>
          </div>
        }
      />
      <FeatureRow
        flip
        title={t('progressTitle')}
        text={t('progressText')}
        visual={
          <div aria-hidden="true" className="p-4 md:p-7">
            <div className="rounded-card border border-border bg-surface px-5 pt-4 pb-20 md:w-[84%]">
              <p className="font-semibold">{t('sampleCourse')}</p>
              <ul className="mt-2 divide-y divide-border">
                {UNITS.map((unit, index) => (
                  <li key={unit.key} className="flex min-h-15 items-center gap-4 py-2">
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block font-semibold">
                        {index + 1}. {t(unit.key)}
                      </span>
                      <span className="block text-text-muted">
                        {t('lessonsDone', { done: unit.done, total: unit.total })}
                      </span>
                    </span>
                    <span className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-track md:w-30">
                      <span
                        className="motion-fill block h-full rounded-full bg-primary"
                        style={{ width: `${String((unit.done / unit.total) * 100)}%` }}
                      />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative -mt-16 flex flex-wrap justify-end gap-3">
              <div className="rounded-card border border-border bg-surface px-4.5 py-4">
                <p className="text-sm text-text-muted">{t('quizPassed')}</p>
                <p className="text-3xl leading-tight font-semibold tracking-[-0.03em]" data-numeric>
                  88%
                </p>
              </div>
              <div className="min-w-44 rounded-card border border-border bg-surface px-4.5 py-4 text-sm">
                <p className="text-text-muted">{t('revise')}</p>
                <p className="mt-0.5 text-base font-semibold">{t('reviseTopic')}</p>
                <p className="text-text-muted">{t('reviseWhy')}</p>
              </div>
            </div>
          </div>
        }
      />
      <FeatureRow
        title={t('languageTitle')}
        text={t('languageText')}
        visual={
          // The phone shows Sinhala and the computer English, whatever the visitor reads.
          <div
            aria-hidden="true"
            className="flex items-end justify-center gap-7 overflow-hidden px-4 pt-7 md:px-7"
          >
            <div
              lang="si"
              className="w-[13.125rem] shrink-0 overflow-hidden rounded-t-[26px] border-[7px] border-b-0 border-text bg-surface"
            >
              <div className="mt-5 aspect-video">
                <LessonFrame />
              </div>
              <div className="px-3 pt-3 pb-6 text-sm">
                <p className="font-semibold">නිව්ටන්ගේ නියම</p>
                <p className="text-text-muted">පාඩම 3, මිනිත්තු 14</p>
                <p className="mt-3 rounded-control bg-primary py-2 text-center text-on-primary">
                  ඊළඟ පාඩම
                </p>
              </div>
            </div>
            <div
              lang="en"
              className="hidden min-w-0 flex-[0_1_20.625rem] overflow-hidden rounded-t-[14px] border-[7px] border-b-0 border-text bg-surface sm:block"
            >
              <div className="aspect-video">
                <LessonFrame />
              </div>
              <div className="px-4 pt-3.5 pb-5 text-sm">
                <p className="font-semibold">Newton’s laws</p>
                <p className="text-text-muted">Lesson 3, 14 min</p>
              </div>
            </div>
          </div>
        }
      />
    </>
  );
}
