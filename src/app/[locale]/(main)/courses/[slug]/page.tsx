import { brand } from '@/config/brand';
import { getPathname, Link, permanentRedirect } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { ClipboardCheck, Globe, Layers, Play, Star } from 'lucide-react';
import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { BackLink } from '@/components/common/page';
import { StatusMark } from '@/components/common/status-mark';
import { Duration } from '@/components/common/duration';
import { CourseOutline } from '@/components/course/course-outline';
import { EnrolBar, EnrolCard, CoursePrice } from '@/components/course/enrol-panel';
import { EnrolmentProvider } from '@/components/course/enrolment-context';
import { PreviewPlayer } from '@/components/course/preview-player';
import { Reviews } from '@/components/course/reviews';
import { ReadMore } from '@/components/course/read-more';
import { SectionNav } from '@/components/course/section-nav';
import { sectionTitle } from '@/components/course/section-title';
import { ShareButton } from '@/components/course/share-button';
import { TutorSummary } from '@/components/course/tutor-summary';
import { env } from '@/env';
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
    // Thumbnails are short-lived signed URLs, so the logo picture is the share image.
    openGraph: {
      type: 'website',
      title: course.title,
      description,
      siteName: brand.name,
      url: `${env.NEXT_PUBLIC_APP_URL}${getPathname({ href: routes.course(course.slug), locale })}`,
      images: '/opengraph-image.png',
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
  const average = format.number(course.rating.average, { maximumFractionDigits: 1 });
  const followsSyllabus = course.outline.some((unit) => unit.syllabusUnit);
  const includes = [
    {
      icon: Play,
      text: (
        <>
          {t('course.lessons', { count: course.lessonCount })}
          {course.totalDurationSeconds > 0 ? ', ' : ''}
          {course.totalDurationSeconds > 0 ? (
            <Duration seconds={course.totalDurationSeconds} />
          ) : null}
        </>
      ),
    },
    ...(course.quizzes.length > 0
      ? [
          {
            icon: ClipboardCheck,
            text: t('course.includesQuizzes', { count: course.quizzes.length }),
          },
        ]
      : []),
    ...(followsSyllabus ? [{ icon: Layers, text: t('course.includesSyllabus') }] : []),
    { icon: Globe, text: t(`medium.${course.medium}`) },
  ];

  const facts = (bare: boolean) => (
    <ul className={cn('flex flex-col gap-3', !bare && 'border-t border-border pt-4')}>
      {includes.map(({ icon: Icon, text }, index) => (
        <li key={index} className="flex items-center gap-3 text-sm">
          <Icon aria-hidden="true" className="size-[1.125rem] shrink-0" strokeWidth={1.7} />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );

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
      <div className="max-w-page mx-auto grid w-full gap-x-12 px-4 pb-24 md:px-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:pb-0">
        {/* Preview and price: first on phones, a sticky column on desktop. */}
        <aside className="-mx-4 md:mx-0 md:pt-9 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="side:top-9 overflow-hidden bg-surface md:rounded-card md:border md:border-border lg:sticky lg:top-24">
            <PreviewPlayer
              courseId={course.id}
              courseSlug={course.slug}
              initialPlayback={course.previewVideo}
              thumbnailUrl={course.thumbnailUrl}
              subject={course.subject}
            />
            <div className="hidden p-5 lg:block">
              <EnrolCard footer={facts(false)}>
                <CoursePrice />
              </EnrolCard>
            </div>
          </div>
        </aside>

        <header className="flex flex-col gap-2.5 py-6 md:py-9 lg:col-start-1 lg:row-start-1">
          <BackLink href={routes.courses} label={t('course.breadcrumb')} />
          <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] md:text-4xl">
            {course.title}
          </h1>
          {course.shortDescription ? (
            <p className="max-w-[60ch] text-[1.0625rem]">{course.shortDescription}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-x-4.5 gap-y-0.5 text-sm">
            {course.rating.count > 0 ? (
              <a
                href="#course-reviews"
                className="inline-flex min-h-11 items-center gap-1.5 underline-offset-4 hover:underline"
              >
                <Star aria-hidden="true" className="size-3.5" fill="currentColor" />
                <span className="font-semibold" data-numeric>
                  {average}
                </span>
                <span className="text-text-muted">
                  ({t('course.ratingCount', { count: course.rating.count })})
                </span>
              </a>
            ) : null}
            <span>
              {t.rich('course.byTutor', {
                name: course.tutor.displayName,
                link: (chunks) => (
                  <Link
                    href={routes.tutor(course.tutor.id)}
                    className="font-medium underline underline-offset-4 hover:no-underline"
                  >
                    {chunks}
                  </Link>
                ),
              })}
            </span>
            <span className="text-text-muted">
              {[
                course.targetExamYear
                  ? t('courseCard.examYear', { year: course.targetExamYear })
                  : null,
                t(`stream.${course.targetStream}`),
              ]
                .filter(Boolean)
                .join(', ')}
            </span>
            <ShareButton title={course.title} />
          </div>
          <div className="mt-2 border-t border-border pt-4 lg:hidden">
            <div className="mb-4">
              <CoursePrice />
            </div>
            {facts(true)}
          </div>
        </header>

        <div
          id="course-overview"
          className="flex min-w-0 scroll-mt-16 flex-col gap-10 lg:col-start-1 lg:row-start-2"
        >
          <SectionNav reviewCount={course.rating.count} />
          {course.learningOutcomes.length > 0 ? (
            <section aria-labelledby="course-outcomes" className="flex flex-col gap-4">
              <h2 id="course-outcomes" className={sectionTitle}>
                {t('course.outcomesTitle')}
              </h2>
              <ul className="grid gap-x-10 gap-y-3 sm:grid-cols-2">
                {course.learningOutcomes.map((outcome) => (
                  <li key={outcome} className="flex gap-3 text-ui">
                    <StatusMark state="done" className="mt-0.5" />
                    {outcome}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {course.fullDescription ? (
            <section aria-labelledby="course-about" className="flex flex-col gap-3">
              <h2 id="course-about" className={sectionTitle}>
                {t('course.aboutTitle')}
              </h2>
              <ReadMore text={course.fullDescription} />
            </section>
          ) : null}

          <CourseOutline quizzes={course.quizzes} />
          <TutorSummary tutor={course.tutor} />
          <Reviews courseId={course.id} rating={course.rating} initial={valueOr(reviews, null)} />
        </div>
      </div>
      <EnrolBar />
    </EnrolmentProvider>
  );
}
