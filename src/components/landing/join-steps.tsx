import { Link } from '@/i18n/navigation';
import { routes } from '@/lib/routes';
import { Button } from '@/ui/components/button';
import { cn } from '@/ui/lib/utils';
import { getTranslations } from 'next-intl/server';
import { heading } from './parts';

const STEPS = [
  {
    key: 'choose',
    drawing: (
      <path d="M18 10c-4-3-9-3.5-13-3v20c4-.5 9 0 13 3 4-3 9-3.5 13-3V7c-4-.5-9 0-13 3zM18 10v20" />
    ),
  },
  {
    key: 'watch',
    drawing: (
      <>
        <rect x="4" y="7" width="28" height="22" rx="3" />
        <path d="M15 13.5v9l7.5-4.5z" fill="currentColor" />
      </>
    ),
  },
  {
    key: 'join',
    drawing: <path d="M8 4h20v28l-4-2.5-3 2.5-3-2.5-3 2.5-3-2.5L8 32zM13 12h10M13 18h10" />,
  },
  {
    key: 'learn',
    drawing: (
      <>
        <path d="M18 7l15 7-15 7L3 14z" fill="currentColor" />
        <path d="M9.5 17.5V25c4.5 4 12.5 4 17 0v-7.5M33 14v9" />
      </>
    ),
  },
] as const;

/** How to join a course: four stops on the dotted path of the picture at the top. */
export async function JoinSteps() {
  const t = await getTranslations('landing.join');
  return (
    <section aria-labelledby="join-title" className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="join-title" className={heading}>
          {t('title')}
        </h2>
        <Button asChild variant="outline" className="min-h-12 px-5 md:min-h-12">
          <Link href={routes.courses}>{t('browse')}</Link>
        </Button>
      </div>
      <ol className="grid lg:grid-cols-4">
        {STEPS.map(({ key, drawing }, index) => {
          const last = index === STEPS.length - 1;
          return (
            <li key={key} className="flex gap-5 lg:flex-col">
              <span aria-hidden="true" className="flex shrink-0 flex-col items-center lg:flex-row">
                <span
                  className={cn(
                    'flex size-21 shrink-0 items-center justify-center rounded-full border-[2.5px] border-text',
                    last ? 'bg-highlight' : 'bg-surface',
                  )}
                >
                  <svg
                    viewBox="0 0 36 36"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-9"
                  >
                    {drawing}
                  </svg>
                </span>
                {last ? null : (
                  <span className="my-2 min-h-7 flex-1 border-l-[3.5px] border-dotted border-text lg:mx-2.5 lg:my-0 lg:min-h-0 lg:border-t-[3.5px] lg:border-l-0" />
                )}
              </span>
              <div className={cn('pt-3.5 lg:pt-0 lg:pr-7 lg:pb-0', !last && 'pb-8')}>
                <h3 className="text-xl leading-snug font-semibold tracking-[-0.02em]">
                  {t(`${key}Title`)}
                </h3>
                <p className="mt-1.5 max-w-[34ch] text-ui leading-relaxed text-text-muted">
                  {t(`${key}Text`)}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
