import { brand } from '@/config/brand';
import { getPathname, Link, permanentRedirect } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { RatingStars } from '@/ui/components/rating';
import { CircleCheck, Clock, GraduationCap, PlayCircle } from 'lucide-react';
import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Duration } from '@/components/common/duration';
import { CourseOutline } from '@/components/course/course-outline';
import { EnrolBar, EnrolCard, CoursePrice } from '@/components/course/enrol-panel';
import { EnrolmentProvider } from '@/components/course/enrolment-context';
import { PreviewPlayer } from '@/components/course/preview-player';
import { Reviews } from '@/components/course/reviews';
import { ShareButton } from '@/components/course/share-button';
import { TutorSummary } from '@/components/course/tutor-summary';
import { env } from '@/env';
import { subjectName } from '@/shared/lib/format';
import { routes } from '@/lib/routes';
import { getCourse, getPricing, getReviews } from '@/lib/server-api';
import { valueOr } from '@/lib/settle';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/courses/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourse(slug);
  if (!course) return {};
  const locale = await getLocale();
  const description = course.shortDescription ?? undefined;
  return {
    title: course.title,
    description,
    alternates: { canonical: getPathname({ href: routes.course(course.slug), locale }) },
    // Thumbnails are short-lived signed URLs, so they are not used as share images.
    openGraph: {
      type: 'website',
      title: course.title,
      description,
      siteName: brand.name,
      url: `${env.NEXT_PUBLIC_APP_URL}${getPathname({ href: routes.course(course.slug), locale })}`,
    },
  };
}

/**
 * Course page (S-CRS-01..07, S-ENR-01..03). Server-rendered for visitors and
 * link previews; enrolment state and the unlocked outline load on the client.
 */
export default async function CoursePage({ params }: PageProps<'/[locale]/courses/[slug]'>) {
  const { slug } = await params;
  const course = await getCourse(slug);
  if (!course) notFound();

  const locale = await getLocale();
  // Old links may use the numeric id: send them to the canonical slug URL.
  if (slug !== course.slug) {
    permanentRedirect({ href: routes.course(course.slug), locale });
  }

  const [reviews, pricing] = await Promise.all([
    Promise.allSettled([getReviews(Number(course.id))]).then(([result]) => result),
    getPricing(course.id),
  ]);
  const t = await getTranslations();
  const format = await getFormatter();
  const subject = subjectName(course.subject, locale);
  const average = format.number(course.rating.average, { maximumFractionDigits: 1 });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: course.shortDescription ?? course.title,
    inLanguage: course.medium === 'ENGLISH' ? 'en' : course.medium === 'TAMIL' ? 'ta' : 'si',
    provider: { '@type': 'Organization', name: brand.name, url: env.NEXT_PUBLIC_APP_URL },
    ...(course.rating.count > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: course.rating.average,
            ratingCount: course.rating.count,
          },
        }
      : {}),
  };

  return (
    <EnrolmentProvider course={course} initialPricing={pricing}>
      <script
        type="application/ld+json"
        // JSON.stringify output with `<` escaped cannot close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <div className="overflow-x-clip pb-40 lg:pb-12">
        <div className="mx-auto grid max-w-[1200px] px-4 md:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-x-12">
          {/* Preview and enrol: first on phones, a sticky column beside the title band on desktop. */}
          <aside className="relative z-10 -mx-4 md:mx-0 md:pt-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-8">
            <div className="flex flex-col overflow-hidden bg-surface md:rounded-card md:border md:border-border lg:sticky lg:top-24 lg:shadow-raised">
              <PreviewPlayer
                courseSlug={course.slug}
                initialPlayback={course.previewVideo}
                thumbnailUrl={course.thumbnailUrl}
                subject={course.subject}
              />
              <div className="hidden p-5 lg:block">
                <EnrolCard>
                  <div className="flex flex-col gap-1">
                    <CoursePrice />
                    <p className="text-sm text-text-muted">
                      {t('course.lessons', { count: course.lessonCount })}
                      {course.totalDurationSeconds > 0 ? ' · ' : ''}
                      {course.totalDurationSeconds > 0 ? (
                        <Duration seconds={course.totalDurationSeconds} />
                      ) : null}
                    </p>
                  </div>
                </EnrolCard>
              </div>
            </div>
          </aside>

          <header className="relative isolate flex flex-col gap-4 py-6 before:absolute before:inset-y-0 before:-right-[100vw] before:-left-[100vw] before:-z-10 before:border-b before:border-border before:bg-surface md:py-8 lg:col-start-1 lg:row-start-1 lg:py-10">
            <nav aria-label={t('course.breadcrumb')} className="text-sm text-text-muted">
              <ol className="flex flex-wrap items-center gap-1">
                <li>
                  <Link
                    href="/courses"
                    className="underline-offset-4 hover:text-text hover:underline"
                  >
                    {t('course.breadcrumb')}
                  </Link>
                </li>
                <li aria-hidden="true">›</li>
                <li>
                  <Link
                    href={`/courses?subject=${String(course.subject.id)}`}
                    className="underline-offset-4 hover:text-text hover:underline"
                  >
                    {subject}
                  </Link>
                </li>
              </ol>
            </nav>
            <div className="flex flex-wrap gap-2">
              <Badge tone="primary">{subject}</Badge>
              <Badge>{t(`medium.${course.medium}`)}</Badge>
              {course.targetExamYear ? (
                <Badge>{t('course.examYear', { year: course.targetExamYear })}</Badge>
              ) : null}
            </div>
            <h1 className="text-2xl leading-snug font-bold md:text-[2rem] md:leading-tight">
              {course.title}
            </h1>
            {course.shortDescription ? (
              <p className="text-lg text-text-muted">{course.shortDescription}</p>
            ) : null}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-text-muted">
              <Link
                href={routes.tutor(course.tutor.id)}
                className="inline-flex items-center gap-1.5 font-medium text-text underline-offset-4 hover:underline"
              >
                <GraduationCap aria-hidden="true" className="size-5 text-primary" />
                {course.tutor.displayName}
              </Link>
              {course.rating.count > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="font-semibold text-text">{average}</span>
                  <RatingStars
                    size="sm"
                    value={course.rating.average}
                    label={t('course.averageOutOf', { rating: average })}
                  />
                  <span>{t('course.ratingCount', { count: course.rating.count })}</span>
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <PlayCircle aria-hidden="true" className="size-5" />
                {t('course.lessons', { count: course.lessonCount })}
              </span>
              {course.totalDurationSeconds > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock aria-hidden="true" className="size-5" />
                  <Duration seconds={course.totalDurationSeconds} />
                </span>
              ) : null}
            </div>
            <div>
              <ShareButton title={course.title} />
            </div>
          </header>

          <div className="flex min-w-0 flex-col gap-10 pt-8 lg:col-start-1 lg:row-start-2">
            {course.learningOutcomes.length > 0 ? (
              <section aria-labelledby="course-outcomes" className="flex flex-col gap-3">
                <h2 id="course-outcomes" className="text-xl font-semibold">
                  {t('course.outcomesTitle')}
                </h2>
                <ul className="grid gap-2 rounded-card border border-border bg-surface p-5 sm:grid-cols-2">
                  {course.learningOutcomes.map((outcome) => (
                    <li key={outcome} className="flex gap-2">
                      <CircleCheck
                        aria-hidden="true"
                        className="mt-1 size-5 shrink-0 text-success"
                      />
                      {outcome}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {course.fullDescription ? (
              <section aria-labelledby="course-about" className="flex flex-col gap-3">
                <h2 id="course-about" className="text-xl font-semibold">
                  {t('course.aboutTitle')}
                </h2>
                <p className="whitespace-pre-line">{course.fullDescription}</p>
              </section>
            ) : null}

            <CourseOutline quizzes={course.quizzes} />
            <TutorSummary tutor={course.tutor} />
            <Reviews courseId={course.id} rating={course.rating} initial={valueOr(reviews, null)} />
          </div>
        </div>
      </div>
      <EnrolBar />
    </EnrolmentProvider>
  );
}
