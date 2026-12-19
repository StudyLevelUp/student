import type { SubjectDto } from '@/api/catalog';
import { subjectVisual } from '@/shared/lib/subject-visual';
import { subjectName } from '@/shared/lib/format';
import { getPathname, Link } from '@/i18n/navigation';
import { ArrowRight, Search } from 'lucide-react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { LANDING_STATS } from '@/content/landing-stats';
import { SubjectOrbit } from './subject-orbit';

/** First viewport of the landing page: the offer, a working search and the numbers. */
export async function LandingHero({ subjects }: { subjects: readonly SubjectDto[] }) {
  const t = await getTranslations('landing');
  const locale = await getLocale();
  const format = await getFormatter();
  const searchAction = getPathname({ href: '/search', locale });

  return (
    <section
      aria-labelledby="landing-title"
      className="relative isolate overflow-hidden bg-primary-hover graph-paper text-on-primary"
    >
      <div className="relative mx-auto max-w-[1200px] px-4 pt-14 pb-10 md:px-6 md:pt-20 md:pb-14">
        <div className="grid items-center gap-x-16 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex min-w-0 flex-col">
            <h1
              id="landing-title"
              className="max-w-3xl text-[2.5rem] leading-[1.15] font-extrabold tracking-[-0.03em] text-on-primary md:text-6xl md:leading-[1.1] lg:text-[3.5rem]"
            >
              {t('hero.title')}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/80 md:text-xl">
              {t('hero.lead')}
            </p>

            <form
              action={searchAction}
              method="get"
              role="search"
              className="mt-8 flex max-w-2xl items-center gap-2 rounded-card bg-surface p-1.5 shadow-raised focus-within:ring-4 focus-within:ring-accent/60"
            >
              <label htmlFor="landing-search" className="sr-only">
                {t('hero.searchLabel')}
              </label>
              <Search aria-hidden="true" className="ml-3 size-5 shrink-0 text-text-muted" />
              <input
                id="landing-search"
                name="q"
                type="search"
                required
                maxLength={100}
                enterKeyHint="search"
                placeholder={t('hero.searchPlaceholder')}
                className="min-h-12 min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex min-h-12 shrink-0 items-center rounded-control bg-primary px-5 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-offset-2"
              >
                {t('hero.searchButton')}
              </button>
            </form>

            {subjects.length > 0 ? (
              <nav aria-label={t('hero.subjects')} className="mt-5 flex flex-col gap-2.5">
                <p className="text-sm font-medium text-white/70">{t('hero.subjects')}</p>
                <ul className="flex flex-wrap gap-2">
                  {subjects.map((subject) => {
                    const { icon: Icon } = subjectVisual(subject.code);
                    return (
                      <li key={subject.id}>
                        <Link
                          href={`/courses?subject=${String(subject.id)}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-medium text-on-primary backdrop-blur-[2px] transition-colors hover:border-white/50 hover:bg-white/20"
                        >
                          <Icon aria-hidden="true" className="size-4" />
                          {subjectName(subject, locale)}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            ) : null}

            <p className="mt-7 text-white/80">
              {t('hero.or')}{' '}
              <Link
                href="/register"
                className="group inline-flex items-center gap-1 font-semibold text-on-primary underline decoration-white/40 underline-offset-4 hover:decoration-white"
              >
                {t('hero.register')}
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </p>
          </div>
          <SubjectOrbit subjects={subjects} />
        </div>

        <dl
          aria-label={t('stats.label')}
          className="mt-14 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-white/20 pt-8 md:mt-20 md:grid-cols-4"
        >
          {LANDING_STATS.map((stat) => (
            <div key={stat.key} className="flex flex-col-reverse gap-1">
              <dt className="text-sm text-white/75">{t(`stats.${stat.key}`)}</dt>
              <dd
                className="text-3xl font-bold tracking-tight text-on-primary md:text-4xl"
                data-numeric
              >
                {format.number(stat.value)}
                {stat.plus ? '+' : ''}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
