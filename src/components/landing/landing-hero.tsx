import { Link } from '@/i18n/navigation';
import { routes } from '@/lib/routes';
import { Button } from '@/ui/components/button';
import { cn } from '@/ui/lib/utils';
import { Play } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { HeroDrawing } from './hero-drawing';
import { column } from './parts';

/** The yellow top: what eLearner is, join, and a lesson to watch now. */
export async function LandingHero({
  freeLessonHref,
}: {
  /** A course with a lesson anyone can watch; null when there is none yet. */
  freeLessonHref: string | null;
}) {
  const t = await getTranslations('landing.hero');
  const locale = await getLocale();
  return (
    <section className="bg-highlight">
      <div
        className={cn(
          column,
          'grid items-center gap-x-14 gap-y-4 pt-8 pb-7 md:grid-cols-[1.3fr_1fr] md:py-7',
        )}
      >
        <div className="flex flex-col gap-4">
          <h1
            className={cn(
              'font-semibold tracking-[-0.045em]',
              // Sinhala letters are wider and need room above and below the line.
              locale === 'en'
                ? 'text-[2.4375rem] leading-[1.04] md:text-[3.25rem] xl:text-[3.875rem]'
                : 'text-[2rem] leading-[1.3] tracking-[-0.02em] md:text-[2.75rem] xl:text-[3.25rem]',
            )}
          >
            {t('title')}
          </h1>
          <p className="text-xl leading-snug font-semibold tracking-[-0.02em] md:text-[1.625rem]">
            {t('subtitle')}
          </p>
          <p className="text-base leading-relaxed text-balance md:text-lg">{t('lead')}</p>
          <ul className="flex flex-wrap gap-2 text-sm font-medium">
            {[t('pace'), t('progress')].map((point) => (
              <li key={point} className="rounded-control bg-text/7 px-3 py-1.5">
                {point}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-x-6 gap-y-2 sm:flex-row sm:items-center md:mt-3">
            <Button asChild size="lg" className="min-h-13 px-7 md:min-h-13">
              <Link href="/register">{t('join')}</Link>
            </Button>
            <Link
              href={freeLessonHref ?? routes.courses}
              className="inline-flex min-h-11 items-center justify-center gap-2 font-medium underline underline-offset-4 hover:no-underline"
            >
              {freeLessonHref ? <Play aria-hidden="true" className="size-4 fill-current" /> : null}
              {freeLessonHref ? t('watchFree') : t('browse')}
            </Link>
          </div>
        </div>
        <HeroDrawing className="mx-auto w-full max-w-[17.5rem] md:mr-4 md:max-w-[27.5rem]" />
      </div>
    </section>
  );
}
