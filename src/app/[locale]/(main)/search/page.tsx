import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { CourseResults } from '@/components/catalogue/course-results';
import { SubjectTabs } from '@/components/catalogue/catalogue-controls';
import { SubjectStartLinks } from '@/components/catalogue/home-dashboard';
import { PageFrame, PageHeader } from '@/components/common/page';
import { SearchForm, SearchFormFallback } from '@/components/layout/search-form';
import { parseCatalogueParams } from '@/lib/catalogue-params';
import { getCourses, getSubjects } from '@/lib/server-api';
import { valueOr } from '@/lib/settle';

export async function generateMetadata({
  searchParams,
}: PageProps<'/[locale]/search'>): Promise<Metadata> {
  const t = await getTranslations('search');
  const { q } = parseCatalogueParams(await searchParams);
  return {
    title: q ? t('resultsFor', { query: q }) : t('metaTitle'),
    // Search result pages are not useful in search engines.
    robots: { index: false },
  };
}

/** Search results (S-CAT-03): the same grid as Home, for ?q=. */
export default async function SearchPage({ searchParams }: PageProps<'/[locale]/search'>) {
  const params = parseCatalogueParams(await searchParams);
  const t = await getTranslations('search');

  const [courses, subjects] = await Promise.allSettled([
    params.q ? getCourses(params) : Promise.resolve(null),
    getSubjects(),
  ]);

  return (
    <PageFrame className="gap-6 md:gap-7">
      <div className="side:flex-row side:items-center side:justify-between side:gap-8 flex flex-col gap-6">
        <PageHeader title={params.q ? t('resultsFor', { query: params.q }) : t('title')} />
        {/* For phones and the side menu, where the top bar has no search box. */}
        <div className="side:flex side:min-w-0 side:flex-1 side:justify-end md:hidden">
          <Suspense fallback={<SearchFormFallback placement="page" />}>
            <SearchForm placement="page" autoFocus={!params.q} />
          </Suspense>
        </div>
      </div>

      {params.q ? (
        <div className="flex flex-col gap-5">
          <SubjectTabs subjects={valueOr(subjects, [])} params={params} pathname="/search" />
          <CourseResults
            page={valueOr(courses, null)}
            params={params}
            pathname="/search"
            emptyTitle={t('emptyTitle', { query: params.q })}
            emptyText={t('emptyText')}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-ui text-text-muted">{t('promptText')}</p>
          <SubjectStartLinks
            subjects={valueOr(subjects, [])}
            label={(await getTranslations('home.start'))('subjects')}
          />
        </div>
      )}
    </PageFrame>
  );
}
