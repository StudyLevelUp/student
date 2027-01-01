import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { ComingSoonRow } from '@/components/catalogue/coming-soon-row';
import { CourseGrid } from '@/components/catalogue/course-card';
import { HomeDashboard } from '@/components/catalogue/home-dashboard';
import { HomeGreeting } from '@/components/catalogue/home-greeting';
import { QuoteBanner } from '@/components/catalogue/quote-banner';
import { PageFrame, sectionLink } from '@/components/common/page';
import { Section } from '@/components/common/section';
import { Link } from '@/i18n/navigation';
import { routes } from '@/lib/routes';
import { getComingSoon, getCourses, getQuotes, getSubjects } from '@/lib/server-api';
import { valueOr } from '@/lib/settle';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('home');
  return { title: t('metaTitle') };
}

const NEW_COURSES = 4;

/**
 * A signed-in student's Home: greeting, the lesson to resume and the study
 * week, their other courses, what to revise, then the newest courses
 * (S-CAT-06..08, S-DASH-05). Personal parts load on the client. Students see
 * it at `/`: proxy.ts sends them here and keeps the address.
 */
export default async function HomePage() {
  // Made for each visit: the quote and the days of the study week are today's.
  await connection();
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
          <CourseGrid courses={newest} oneRow />
        </Section>
      ) : null}
      <ComingSoonRow items={valueOr(comingSoon, [])} />
    </PageFrame>
  );
}
