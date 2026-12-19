import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { CourseResults } from '@/components/catalogue/course-results';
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
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-6 md:py-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold md:text-3xl">
          {params.q ? t('resultsFor', { query: params.q }) : t('title')}
        </h1>
        {/* The header search box is hidden on phones; this one is always here. */}
        <div className="md:hidden">
          <Suspense fallback={<SearchFormFallback />}>
            <SearchForm autoFocus={!params.q} />
          </Suspense>
        </div>
      </div>

      {params.q ? (
        <CourseResults
          page={valueOr(courses, null)}
          subjects={valueOr(subjects, [])}
          params={params}
          pathname="/search"
          emptyTitle={t('emptyTitle', { query: params.q })}
          emptyText={t('emptyText')}
        />
      ) : (
        <div className="flex flex-col gap-1 py-6 text-center">
          <p className="text-xl font-semibold">{t('promptTitle')}</p>
          <p className="text-text-muted">{t('promptText')}</p>
        </div>
      )}
    </div>
  );
}
