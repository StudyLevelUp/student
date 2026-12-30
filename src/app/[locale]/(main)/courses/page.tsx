import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { ComingSoonRow } from '@/components/catalogue/coming-soon-row';
import { ActiveFilters, SubjectTabs } from '@/components/catalogue/catalogue-controls';
import { CourseResults } from '@/components/catalogue/course-results';
import { PageFrame, PageHeader } from '@/components/common/page';
import { SearchForm, SearchFormFallback } from '@/components/layout/search-form';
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
  const subjectList = valueOr(subjects, []);

  // How many courses each tab holds; a count that cannot be read is left out.
  const counts = Object.fromEntries(
    (
      await Promise.all(
        [undefined, ...subjectList.map((subject) => subject.id)].map(async (subjectId) => {
          const result = await getCourses({
            page: 1,
            sort: 'newest',
            subjectId,
            examYear: params.examYear,
            medium: params.medium,
          }).catch(() => null);
          return result ? [[String(subjectId ?? 'all'), result.meta.total] as const] : [];
        }),
      )
    ).flat(),
  );

  return (
    <PageFrame>
      <div className="flex items-center justify-between gap-8">
        <PageHeader title={t('allCourses.title')} description={t('allCourses.lead')} />
        {/* With the side menu there is no top bar, so the search box is here. */}
        <div className="side:flex hidden min-w-0 flex-1 justify-end">
          <Suspense fallback={<SearchFormFallback placement="page" />}>
            <SearchForm placement="page" />
          </Suspense>
        </div>
      </div>
      <div className="flex flex-col gap-5 md:-mt-2">
        {subjectList.length > 0 ? (
          <SubjectTabs subjects={subjectList} counts={counts} params={params} pathname="/courses" />
        ) : null}
        <ActiveFilters params={params} pathname="/courses" />
        <CourseResults
          page={page}
          params={params}
          pathname="/courses"
          emptyTitle={t('catalogue.emptyTitle')}
          emptyText={t('catalogue.emptyText')}
          emptyQuote={emptyQuotes[0]?.quoteText}
        />
      </div>
      <ComingSoonRow items={valueOr(comingSoon, [])} />
    </PageFrame>
  );
}
