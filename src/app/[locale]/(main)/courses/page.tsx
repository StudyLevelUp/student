import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ComingSoonRow } from '@/components/catalogue/coming-soon-row';
import { CourseResults } from '@/components/catalogue/course-results';
import { parseCatalogueParams } from '@/lib/catalogue-params';
import { getComingSoon, getCourses, getQuotes, getSubjects } from '@/lib/server-api';
import { valueOr } from '@/lib/settle';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('allCourses');
  return { title: t('metaTitle') };
}

/** The whole catalogue for everyone: subject filter, sort and pages. */
export default async function CoursesPage({ searchParams }: PageProps<'/[locale]/courses'>) {
  const params = { ...parseCatalogueParams(await searchParams), q: undefined };
  const [courses, subjects, comingSoon] = await Promise.allSettled([
    getCourses(params),
    getSubjects(),
    getComingSoon(),
  ]);
  const page = valueOr(courses, null);
  const emptyQuotes =
    page?.items.length === 0 ? await getQuotes('empty_state').catch(() => []) : [];
  const t = await getTranslations();

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-4 py-6 md:px-6 md:py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold md:text-[2rem] md:leading-tight">
          {t('allCourses.title')}
        </h1>
        <p className="max-w-2xl text-text-muted">{t('allCourses.lead')}</p>
      </div>
      <CourseResults
        page={page}
        subjects={valueOr(subjects, [])}
        params={params}
        pathname="/courses"
        emptyTitle={t('catalogue.emptyTitle')}
        emptyText={t('catalogue.emptyText')}
        emptyQuote={emptyQuotes[0]?.quoteText}
      />
      <ComingSoonRow items={valueOr(comingSoon, [])} />
    </div>
  );
}
