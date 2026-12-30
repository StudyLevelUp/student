import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { cookies } from 'next/headers';
import { ComingSoonRow } from '@/components/catalogue/coming-soon-row';
import { CourseGrid } from '@/components/catalogue/course-card';
import { HomeDashboard } from '@/components/catalogue/home-dashboard';
import { HomeGreeting } from '@/components/catalogue/home-greeting';
import { QuoteBanner } from '@/components/catalogue/quote-banner';
import { PageFrame, sectionLink } from '@/components/common/page';
import { Section } from '@/components/common/section';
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
import { Link } from '@/i18n/navigation';
import { routes } from '@/lib/routes';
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

/** Guests: what eLearner is, a working search and real courses, then sign-up. */
async function Landing() {
  const [subjects, courses] = await Promise.allSettled([
    getSubjects(),
    getCourses({ page: 1, sort: 'rating' }),
  ]);
  const subjectList = valueOr(subjects, []);
  const topCourses = valueOr(courses, null)?.items ?? [];
  return (
    // The closing band meets the footer, without the gap other pages keep above it.
    <div className="-mb-14 bg-surface">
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

const NEW_COURSES = 3;

/**
 * Home. Guests get the landing page; signed-in students (per the session hint
 * cookie) get their own Home: greeting, the lesson to resume and the study
 * week, their other courses, what to revise, then the newest courses
 * (S-CAT-06..08, S-DASH-05). Personal parts load on the client.
 */
export default async function HomePage() {
  if (!(await signedIn())) return <Landing />;

  const [courses, subjects, quotes, comingSoon] = await Promise.allSettled([
    getCourses({ page: 1, sort: 'newest' }),
    getSubjects(),
    getQuotes('home'),
    getComingSoon(),
  ]);
  const newest = valueOr(courses, null)?.items.slice(0, NEW_COURSES) ?? [];
  const t = await getTranslations('home');

  return (
    <PageFrame>
      <div className="flex flex-col gap-0.5">
        <HomeGreeting />
        <QuoteBanner quotes={valueOr(quotes, [])} />
      </div>
      <HomeDashboard subjects={valueOr(subjects, [])} />
      {newest.length > 0 ? (
        <Section
          id="new-courses"
          title={t('newCoursesTitle')}
          className="gap-4"
          actions={
            <Link href={routes.courses} className={sectionLink}>
              {t('allCoursesLink')}
            </Link>
          }
        >
          <CourseGrid courses={newest} />
        </Section>
      ) : null}
      <ComingSoonRow items={valueOr(comingSoon, [])} />
    </PageFrame>
  );
}
