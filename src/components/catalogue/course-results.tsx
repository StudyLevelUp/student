import type { CourseCardDto, SubjectDto } from '@/api/catalog';
import type { PageMetaDto } from '@/api/core';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { SearchBooksIllustration } from '@/ui/components/illustrations';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import { useTranslations } from 'next-intl';
import type { CatalogueParams } from '@/lib/catalogue-params';
import { catalogueHref } from '@/lib/catalogue-params';
import { Pagination, SortLinks, SubjectChips } from './catalogue-controls';
import { CourseGrid } from './course-card';

export type CoursePage = { items: CourseCardDto[]; meta: PageMetaDto } | null;

/** Filters, sort, grid, empty and error states, and pages: shared by Home and Search. */
export function CourseResults({
  page,
  subjects,
  params,
  pathname,
  emptyQuote,
  emptyTitle,
  emptyText,
  hideSubjects = false,
}: {
  /** null: the courses failed to load. */
  page: CoursePage;
  subjects: readonly SubjectDto[];
  params: CatalogueParams;
  pathname: string;
  emptyQuote?: string | null;
  emptyTitle: string;
  emptyText: string;
  /** The page shows the subject tabs itself (Courses page); the count sits beside the sort. */
  hideSubjects?: boolean;
}) {
  const t = useTranslations();
  const filtered = params.subjectId !== undefined;

  return (
    <div className="flex flex-col gap-5">
      <div
        className={cn(
          'flex gap-3 md:flex-row md:items-center md:justify-between',
          hideSubjects ? 'flex-row items-center justify-between' : 'flex-col',
        )}
      >
        {hideSubjects ? (
          <p className="text-sm text-text-muted" aria-live="polite">
            {page && page.items.length > 0 ? (
              <span className="font-semibold text-text">
                {t('catalogue.count', { count: page.meta.total })}
              </span>
            ) : null}
          </p>
        ) : subjects.length > 0 ? (
          <SubjectChips subjects={subjects} params={params} pathname={pathname} />
        ) : (
          <span />
        )}
        <SortLinks params={params} pathname={pathname} />
      </div>

      {page === null ? (
        <ErrorState
          title={t('catalogue.loadError')}
          description={t('errors.network')}
          action={
            <Button asChild variant="outline">
              <Link href={catalogueHref(pathname, params)}>{t('common.retry')}</Link>
            </Button>
          }
        />
      ) : page.items.length === 0 ? (
        <EmptyState
          illustration={<SearchBooksIllustration />}
          title={emptyTitle}
          description={emptyText}
          quote={emptyQuote}
          action={
            filtered || params.q ? (
              <Button asChild variant="outline">
                <Link href={pathname}>{t('catalogue.showAll')}</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          {hideSubjects ? null : (
            <p className="text-sm text-text-muted" aria-live="polite">
              {t('catalogue.count', { count: page.meta.total })}
            </p>
          )}
          <CourseGrid courses={page.items} />
          <Pagination params={params} pathname={pathname} totalPages={page.meta.totalPages} />
        </>
      )}
    </div>
  );
}
