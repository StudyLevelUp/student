import type { CourseCardDto } from '@/api/catalog';
import type { PageMetaDto } from '@/api/core';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { useTranslations } from 'next-intl';
import type { CatalogueParams } from '@/lib/catalogue-params';
import { catalogueHref } from '@/lib/catalogue-params';
import { routes } from '@/lib/routes';
import { Pagination } from './catalogue-controls';
import { CourseGrid } from './course-card';
import { SortSelect } from './sort-select';

export type CoursePage = { items: CourseCardDto[]; meta: PageMetaDto } | null;

/** Count, sort, grid, empty and error states, and pages: shared by Courses and Search. */
export function CourseResults({
  page,
  params,
  pathname,
  emptyQuote,
  emptyTitle,
  emptyText,
}: {
  /** null: the courses failed to load. */
  page: CoursePage;
  params: CatalogueParams;
  pathname: string;
  emptyQuote?: string | null;
  emptyTitle: string;
  emptyText: string;
}) {
  const t = useTranslations();

  if (page === null) {
    return (
      <ErrorState
        title={t('catalogue.loadError')}
        description={t('errors.network')}
        action={
          <Button asChild>
            <Link href={catalogueHref(pathname, params)}>{t('common.retry')}</Link>
          </Button>
        }
      />
    );
  }
  if (page.items.length === 0) {
    return (
      <EmptyState
        drawing="lost"
        title={emptyTitle}
        description={
          <>
            <p>{emptyText}</p>
            {emptyQuote ? <p className="mt-1.5 text-sm">{emptyQuote}</p> : null}
          </>
        }
        action={
          params.subjectId !== undefined || params.examYear || params.medium || params.q ? (
            <Button asChild>
              <Link href={routes.courses}>{t('catalogue.showAll')}</Link>
            </Button>
          ) : undefined
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-text-muted" aria-live="polite">
          {t('catalogue.count', { count: page.meta.total })}
        </p>
        <SortSelect params={params} pathname={pathname} />
      </div>
      <CourseGrid courses={page.items} />
      <Pagination params={params} pathname={pathname} totalPages={page.meta.totalPages} />
    </div>
  );
}
