import type { SubjectDto } from '@/api/catalog';
import { subjectVisual } from '@/shared/lib/subject-visual';
import { subjectName } from '@/shared/lib/format';
import { getPathname, Link } from '@/i18n/navigation';
import { ArrowRight, Search } from 'lucide-react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { LANDING_STATS } from '@/content/landing-stats';
import { ProductPreview } from './product-preview';

/**
 * First viewport of the landing page: the promise, a working search, the
 * subjects, then a picture of a real lesson and the numbers.
 */
export async function LandingHero({ subjects }: { subjects: readonly SubjectDto[] }) {
  const t = await getTranslations('landing');
  const locale = await getLocale();
  const format = await getFormatter();
  const searchAction = getPathname({ href: '/search', locale });

  return (
    <section aria-labelledby="landing-title" className="bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center px-4 pt-14 pb-12 text-center md:px-6 md:pt-20 md:pb-16">
        <h1
          id="landing-title"
          className="max-w-[17ch] text-[2.5rem] leading-[1.08] font-semibold tracking-[-0.035em] md:text-6xl lg:text-[4rem]"
        >
          {t('hero.title')}
        </h1>
        <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-text-muted md:text-xl">
          {t('hero.lead')}
        </p>

        <form
          action={searchAction}
          method="get"
          role="search"
          className="mt-8 flex w-full max-w-2xl items-center gap-2 rounded-card border border-border-strong bg-surface p-1.5 shadow-soft transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15"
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
          <nav aria-label={t('hero.subjects')} className="mt-5 flex flex-col items-center gap-2.5">
            <p className="text-sm font-medium text-text-muted">{t('hero.subjects')}</p>
            <ul className="flex flex-wrap justify-center gap-2">
              {subjects.map((subject) => {
                const { icon: Icon } = subjectVisual(subject.code);
                return (
                  <li key={subject.id}>
                    <Link
                      href={`/courses?subject=${String(subject.id)}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-medium text-text transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary-hover"
                    >
                      <Icon aria-hidden="true" className="size-4 text-primary" />
                      {subjectName(subject, locale)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        ) : null}

        <p className="mt-7 text-text-muted">
          {t('hero.or')}{' '}
          <Link
            href="/register"
            className="group inline-flex items-center gap-1 font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary"
          >
            {t('hero.register')}
            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </p>
        <p className="mt-3 text-sm text-text-muted">{t('hero.note')}</p>
      </div>

      <div className="mx-auto max-w-[1200px] px-4 pb-16 md:px-6 md:pb-24">
        <ProductPreview />

        <dl
          aria-label={t('stats.label')}
          className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 md:mt-16 md:grid-cols-4"
        >
          {LANDING_STATS.map((stat) => (
            <div key={stat.key} className="flex flex-col-reverse gap-1 border-l border-border pl-5">
              <dt className="text-sm text-text-muted">{t(`stats.${stat.key}`)}</dt>
              <dd
                className="text-3xl font-semibold tracking-[-0.03em] text-text md:text-4xl"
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
