import type { SubjectDto } from '@/api/catalog';
import { subjectVisual } from '@/shared/lib/subject-visual';
import { subjectName } from '@/shared/lib/format';
import { getPathname, Link } from '@/i18n/navigation';
import { ArrowRight, ChevronDown, Search } from 'lucide-react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { LANDING_STATS } from '@/content/landing-stats';
import { POPULAR_SEARCHES } from '@/content/popular-searches';
import { ProductPreview } from './product-preview';
import { RotatingSearchInput } from './rotating-search-input';

/** Three faint flight paths behind the hero: decoration only. */
function FlightPaths() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 560"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 size-full"
    >
      <path
        pathLength={1}
        className="motion-draw"
        style={{ animationDelay: `150ms` }}
        d="M-40 520C300 300 720 230 1480 300"
        stroke="#1C3AA9"
        strokeOpacity=".08"
        strokeWidth="2"
        fill="none"
      />
      <path
        pathLength={1}
        className="motion-draw"
        style={{ animationDelay: `400ms` }}
        d="M-40 560C340 360 760 300 1480 360"
        stroke="#1C3AA9"
        strokeOpacity=".06"
        strokeWidth="2"
        fill="none"
      />
      <path
        pathLength={1}
        className="motion-draw"
        style={{ animationDelay: `650ms` }}
        d="M-40 600C380 420 800 370 1480 420"
        stroke="#C99A2E"
        strokeOpacity=".12"
        strokeWidth="2"
        fill="none"
      />
    </svg>
  );
}

/**
 * First viewport of the landing page, centred on a soft sapphire tint: the
 * promise, a search that can be narrowed to one subject, popular searches,
 * the subjects, the two ways in, and the numbers. A picture of a real lesson
 * follows below.
 */
export async function LandingHero({ subjects }: { subjects: readonly SubjectDto[] }) {
  const t = await getTranslations('landing');
  const locale = await getLocale();
  const format = await getFormatter();
  const searchAction = getPathname({ href: '/search', locale });
  const lang = locale === 'en' ? 'en' : 'si';

  return (
    <>
      <section
        aria-labelledby="landing-title"
        className="relative isolate overflow-hidden bg-[linear-gradient(180deg,#f2f5fe_0%,#f7f9ff_55%,var(--color-surface)_100%)]"
      >
        <FlightPaths />
        <div className="relative mx-auto flex max-w-[1200px] flex-col items-center px-4 pt-14 pb-14 text-center md:px-6 md:pt-22 md:pb-16">
          <h1
            id="landing-title"
            className={
              lang === 'si'
                ? 'motion-rise max-w-[18ch] text-[2.125rem] leading-[1.3] font-semibold tracking-[-0.01em] md:text-5xl lg:text-[3.25rem]'
                : 'motion-rise max-w-[15ch] text-[2.5rem] leading-[1.06] font-semibold tracking-[-0.04em] md:text-6xl lg:text-[4.125rem]'
            }
          >
            {t.rich('hero.title', {
              em: (chunks) => <span className="text-primary">{chunks}</span>,
            })}
          </h1>
          <p className="motion-rise mt-5 max-w-[58ch] text-lg leading-relaxed text-text-muted [animation-delay:90ms] md:text-[1.1875rem]">
            {t('hero.lead')}
          </p>

          <form
            action={searchAction}
            method="get"
            role="search"
            className="motion-rise mt-8 flex h-15 w-full max-w-[720px] items-center rounded-card border border-border-strong bg-surface p-1.5 shadow-[0_1px_2px_rgb(11_18_32/0.06),0_12px_32px_-16px_rgb(28_58_169/0.28)] transition-[border-color,box-shadow] [animation-delay:180ms] focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15"
          >
            {subjects.length > 0 ? (
              <div className="relative hidden h-full shrink-0 border-r border-border sm:block">
                <label htmlFor="landing-subject" className="sr-only">
                  {t('hero.subjectLabel')}
                </label>
                <select
                  id="landing-subject"
                  name="subject"
                  defaultValue=""
                  className="h-full cursor-pointer appearance-none rounded-l-control bg-transparent pr-9 pl-3.5 text-[0.9375rem] font-medium text-text focus:outline-none focus-visible:bg-primary-soft"
                >
                  <option value="">{t('hero.allSubjects')}</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subjectName(subject, locale)}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-muted"
                />
              </div>
            ) : null}
            <label htmlFor="landing-search" className="sr-only">
              {t('hero.searchLabel')}
            </label>
            <Search aria-hidden="true" className="mx-3 size-5 shrink-0 text-text-muted" />
            <RotatingSearchInput
              id="landing-search"
              name="q"
              type="search"
              required
              maxLength={100}
              enterKeyHint="search"
              placeholder={t('hero.searchPlaceholder')}
              examples={POPULAR_SEARCHES.map((item) =>
                t('hero.tryTopic', { topic: item.label[lang] }),
              )}
              className="h-full min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-full shrink-0 items-center rounded-control bg-primary px-5 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-offset-2 md:px-6"
            >
              {t('hero.searchButton')}
            </button>
          </form>

          <p className="motion-rise mt-4 flex flex-wrap justify-center gap-x-1.5 gap-y-1 text-sm text-text-muted [animation-delay:260ms]">
            <span>{t('hero.popular')}</span>
            {POPULAR_SEARCHES.map((item, index) => (
              <span key={item.q}>
                <Link
                  href={{ pathname: '/search', query: { q: item.q } }}
                  className="font-medium text-primary underline-offset-4 hover:text-primary-hover hover:underline"
                >
                  {item.label[lang]}
                </Link>
                {index < POPULAR_SEARCHES.length - 1 ? (
                  <span aria-hidden="true" className="ml-1.5">
                    ·
                  </span>
                ) : null}
              </span>
            ))}
          </p>

          {subjects.length > 0 ? (
            <nav
              aria-label={t('hero.subjects')}
              className="motion-rise mt-6 [animation-delay:320ms]"
            >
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

          <p className="motion-rise mt-7 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-[0.9375rem] text-text-muted [animation-delay:380ms]">
            <span>{t('hero.newHere')}</span>
            <Link
              href="/register"
              className="group inline-flex items-center gap-1 font-semibold text-primary hover:text-primary-hover"
            >
              {t('hero.register')}
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition-transform group-hover:translate-x-0.5"
              />
            </Link>
            <span aria-hidden="true" className="text-border-strong">
              ·
            </span>
            <Link href="/courses" className="font-semibold text-primary hover:text-primary-hover">
              {t('courses.browseAll')}
            </Link>
          </p>

          <dl
            aria-label={t('stats.label')}
            className="motion-rise mt-12 grid w-full max-w-[760px] grid-cols-2 gap-y-4 rounded-[14px] border border-border bg-surface/70 py-4 [animation-delay:460ms] md:mt-14 md:grid-cols-4"
          >
            {LANDING_STATS.map((stat, index) => (
              <div
                key={stat.key}
                className={
                  index % 2 === 1
                    ? 'flex flex-col-reverse items-center gap-0.5 border-l border-primary-soft px-4'
                    : 'flex flex-col-reverse items-center gap-0.5 px-4 md:border-l md:border-primary-soft md:first:border-l-0'
                }
              >
                <dt className="text-[13px] text-text-muted">{t(`stats.${stat.key}`)}</dt>
                <dd className="text-2xl font-semibold tracking-[-0.02em] text-text" data-numeric>
                  {format.number(stat.value)}
                  {stat.plus ? '+' : ''}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="bg-surface">
        <div className="mx-auto max-w-[1200px] px-4 pt-4 pb-16 md:px-6 md:pb-24">
          <ProductPreview />
        </div>
      </div>
    </>
  );
}
