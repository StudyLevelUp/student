import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { cookies } from 'next/headers';
import { ComingSoonRow } from '@/components/catalogue/coming-soon-row';
import { ContinueLearning } from '@/components/catalogue/continue-learning';
import { CourseResults } from '@/components/catalogue/course-results';
import { HomeGreeting } from '@/components/catalogue/home-greeting';
import { QuoteBanner } from '@/components/catalogue/quote-banner';
import { HowItWorks } from '@/components/landing/how-it-works';
import { LandingHero } from '@/components/landing/landing-hero';
import { StudentReviews } from '@/components/landing/student-reviews';
import {
  ClosingCta,
  FaqSection,
  FeatureRows,
  SubjectsSection,
  TopCoursesSection,
  TrustSection,
} from '@/components/landing/landing-sections';
import { parseCatalogueParams } from '@/lib/catalogue-params';
import { getComingSoon, getCourses, getQuotes, getSubjects } from '@/lib/server-api';
import { SESSION_HINT_COOKIE } from '@/lib/session-hint';
import { valueOr } from '@/lib/settle';

async function signedIn(): Promise<boolean> {
  return (await cookies()).get(SESSION_HINT_COOKIE)?.value === '1';
}

export async function generateMetadata(): Promise<Metadata> {
  if (await signedIn()) {
    const t = await getTranslations('home');
    return { title: t('metaTitle') };
  }
  const t = await getTranslations('landing');
  return { title: { absolute: t('metaTitle') }, description: t('metaDescription') };
}

/** Guests: what Uniwings is, a working search and real courses, then sign-up. */
async function Landing() {
  const [subjects, courses] = await Promise.allSettled([
    getSubjects(),
    getCourses({ page: 1, sort: 'rating' }),
  ]);
  const subjectList = valueOr(subjects, []);
  const topCourses = valueOr(courses, null)?.items ?? [];
  return (
    // The closing band meets the footer, without the gap other pages keep above it.
    <div className="-mb-16 bg-surface">
      <LandingHero subjects={subjectList} />
      <SubjectsSection subjects={subjectList} />
      <FeatureRows courses={topCourses} />
      <HowItWorks />
      <TopCoursesSection courses={topCourses} />
      <StudentReviews courses={topCourses} />
      <TrustSection />
      <FaqSection />
      <ClosingCta />
    </div>
  );
}

/**
 * Home. Guests get the landing page; signed-in students (per the session hint
 * cookie) get their own Home: continue learning and the catalogue
 * (S-CAT-01..08). Personal parts load on the client.
 */
export default async function HomePage({ searchParams }: PageProps<'/[locale]'>) {
  if (!(await signedIn())) return <Landing />;
  const params = parseCatalogueParams(await searchParams);
  // A search typed on Home belongs on the search page.
  const browse = { ...params, q: undefined };

  const [courses, subjects, quotes, comingSoon] = await Promise.allSettled([
    getCourses(browse),
    getSubjects(),
    getQuotes('home'),
    getComingSoon(),
  ]);
  const page = valueOr(courses, null);
  const emptyQuotes =
    page?.items.length === 0 ? await getQuotes('empty_state').catch(() => []) : [];

  const t = await getTranslations();

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-4 py-6 md:px-6 md:py-10">
      <section className="flex flex-col gap-3">
        <HomeGreeting />
        <p className="max-w-2xl text-text-muted">{t('home.intro')}</p>
        <QuoteBanner quotes={valueOr(quotes, [])} />
      </section>

      <ContinueLearning />

      <section aria-labelledby="courses" className="flex flex-col gap-4">
        <h2 id="courses" className="text-lg font-semibold md:text-xl">
          {t('home.coursesTitle')}
        </h2>
        <CourseResults
          page={page}
          subjects={valueOr(subjects, [])}
          params={browse}
          pathname="/"
          emptyTitle={t('catalogue.emptyTitle')}
          emptyText={t('catalogue.emptyText')}
          emptyQuote={emptyQuotes[0]?.quoteText}
        />
      </section>

      <ComingSoonRow items={valueOr(comingSoon, [])} />
    </div>
  );
}
