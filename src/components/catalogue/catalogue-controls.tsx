import type { SubjectDto } from '@/api/catalog';
import { Link } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { catalogueHref, type CatalogueParams } from '@/lib/catalogue-params';
import { subjectName } from '@/shared/lib/format';

/** Subject filter as tabs (S-CAT-02). Plain links: they work before JavaScript loads. */
export function SubjectTabs({
  subjects,
  counts,
  params,
  pathname,
}: {
  subjects: readonly SubjectDto[];
  /** Courses per subject id ("all" for the lot); left out where unknown. */
  counts?: Readonly<Record<string, number>>;
  params: CatalogueParams;
  pathname: string;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const options = [
    { id: undefined, label: t('subjects.all') },
    ...subjects.map((subject) => ({ id: subject.id, label: subjectName(subject, locale) })),
  ];
  return (
    <nav
      aria-label={t('catalogue.filterLabel')}
      className="-mx-4 overflow-x-auto overflow-y-hidden px-4 md:mx-0 md:px-0"
    >
      <ul className="flex min-w-max shadow-[inset_0_-1px_0_var(--color-border)]">
        {options.map((option) => {
          const active = option.id === params.subjectId;
          const count = counts?.[String(option.id ?? 'all')];
          return (
            <li key={option.id ?? 'all'}>
              <Link
                href={catalogueHref(pathname, { ...params, subjectId: option.id, page: 1 })}
                aria-current={active ? 'true' : undefined}
                scroll={false}
                className={cn(
                  'inline-flex min-h-11 items-center gap-2 border-b-[3px] px-3.5 text-sm whitespace-nowrap transition-colors focus-visible:-outline-offset-2',
                  active
                    ? 'border-highlight font-semibold text-text'
                    : 'border-transparent text-text-muted hover:text-text',
                )}
              >
                {option.label}
                {count === undefined ? null : (
                  <span className="text-xs font-normal text-text-muted" data-numeric>
                    {count}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The exam year and medium in use (from the front page's boxes), each with a way to drop it. */
export function ActiveFilters({ params, pathname }: { params: CatalogueParams; pathname: string }) {
  const t = useTranslations();
  const filters = [
    ...(params.examYear
      ? [
          {
            key: 'year',
            label: t('courseCard.examYear', { year: String(params.examYear) }),
            without: { ...params, examYear: undefined, page: 1 },
          },
        ]
      : []),
    ...(params.medium
      ? [
          {
            key: 'medium',
            label: t(`medium.${params.medium}`),
            without: { ...params, medium: undefined, page: 1 },
          },
        ]
      : []),
  ];
  if (filters.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {filters.map((filter) => (
        <li key={filter.key}>
          <Link
            href={catalogueHref(pathname, filter.without)}
            scroll={false}
            aria-label={t('catalogue.removeFilter', { filter: filter.label })}
            className="inline-flex min-h-11 items-center gap-2 rounded-control border border-border-strong bg-surface px-3.5 text-sm font-medium hover:bg-surface-muted"
          >
            {filter.label}
            <X aria-hidden="true" className="size-4" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Page numbers to show: first, last, and the pages around the current one. */
function pageList(page: number, total: number): (number | 'gap')[] {
  const pages = new Set([1, total, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((x, y) => x - y);
  const out: (number | 'gap')[] = [];
  sorted.forEach((p, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && p - previous > 1) out.push('gap');
    out.push(p);
  });
  return out;
}

export function Pagination({
  params,
  pathname,
  totalPages,
}: {
  params: CatalogueParams;
  pathname: string;
  totalPages: number;
}) {
  const t = useTranslations('catalogue');
  if (totalPages <= 1) return null;
  const step =
    'inline-flex min-h-11 items-center gap-1 rounded-control border border-border-strong bg-surface px-3.5 text-sm font-medium hover:bg-surface-muted';
  return (
    <nav aria-label={t('pagination')} className="flex items-center justify-center gap-1.5 pt-4">
      {params.page > 1 ? (
        <Link href={catalogueHref(pathname, { ...params, page: params.page - 1 })} className={step}>
          <ChevronLeft aria-hidden="true" className="size-4" />
          {t('previousPage')}
        </Link>
      ) : null}
      <span className="sr-only">{t('pageOf', { page: params.page, total: totalPages })}</span>
      <ul className="hidden items-center gap-1 sm:flex" data-numeric>
        {pageList(params.page, totalPages).map((item, index) =>
          item === 'gap' ? (
            <li key={`gap-${String(index)}`} aria-hidden="true" className="px-1 text-text-muted">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={catalogueHref(pathname, { ...params, page: item })}
                aria-current={item === params.page ? 'page' : undefined}
                className={cn(
                  'inline-flex size-10 items-center justify-center rounded-control text-sm font-medium',
                  item === params.page
                    ? 'bg-primary text-on-primary'
                    : 'text-text hover:bg-surface-muted',
                )}
              >
                {item}
              </Link>
            </li>
          ),
        )}
      </ul>
      <span aria-hidden="true" className="px-2 text-sm text-text-muted sm:hidden">
        {t('pageOf', { page: params.page, total: totalPages })}
      </span>
      {params.page < totalPages ? (
        <Link href={catalogueHref(pathname, { ...params, page: params.page + 1 })} className={step}>
          {t('nextPage')}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      ) : null}
    </nav>
  );
}
