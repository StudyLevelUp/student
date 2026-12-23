import type { SubjectDto } from '@/api/catalog';
import { Link } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { catalogueHref, type CatalogueParams } from '@/lib/catalogue-params';
import { subjectName } from '@/shared/lib/format';
import { subjectVisual } from '@/shared/lib/subject-visual';

const chip =
  'inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm md:min-h-9 font-medium whitespace-nowrap transition-colors duration-150';

/** Subject filter chips (S-CAT-02). Plain links: they work before JavaScript loads. */
export function SubjectChips({
  subjects,
  params,
  pathname,
  variant = 'chips',
}: {
  subjects: readonly SubjectDto[];
  params: CatalogueParams;
  pathname: string;
  /** tabs: underlined, for the top of the Courses page. */
  variant?: 'chips' | 'tabs';
}) {
  const t = useTranslations();
  const locale = useLocale();
  const options = [
    { id: undefined, code: null, label: t('subjects.all') },
    ...subjects.map((subject) => ({
      id: subject.id,
      code: subject.code,
      label: subjectName(subject, locale),
    })),
  ];
  if (variant === 'tabs') {
    return (
      <nav aria-label={t('catalogue.filterLabel')} className="-mx-4 overflow-x-auto px-4">
        <ul className="flex gap-1">
          {options.map((option) => {
            const active = option.id === params.subjectId;
            return (
              <li key={option.id ?? 'all'}>
                <Link
                  href={catalogueHref(pathname, { ...params, subjectId: option.id, page: 1 })}
                  aria-current={active ? 'true' : undefined}
                  scroll={false}
                  className={cn(
                    'inline-flex min-h-12 items-center gap-2 px-3 text-[0.9375rem] font-medium whitespace-nowrap transition-colors',
                    active
                      ? 'text-text shadow-[inset_0_-2px_0_var(--color-primary)]'
                      : 'text-text-muted hover:text-text',
                  )}
                >
                  {option.code ? (
                    <span
                      aria-hidden="true"
                      className={cn('size-2 rounded-full', subjectVisual(option.code).className)}
                    />
                  ) : null}
                  {option.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }
  return (
    <nav aria-label={t('catalogue.filterLabel')} className="-mx-4 overflow-x-auto px-4 pb-1">
      <ul className="flex gap-2">
        {options.map((option) => {
          const active = option.id === params.subjectId;
          return (
            <li key={option.id ?? 'all'}>
              <Link
                href={catalogueHref(pathname, { ...params, subjectId: option.id, page: 1 })}
                aria-current={active ? 'true' : undefined}
                scroll={false}
                className={cn(
                  chip,
                  active
                    ? 'border-text bg-text text-surface'
                    : 'border-border bg-surface text-text hover:border-border-strong hover:bg-surface-muted',
                )}
              >
                {option.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Newest / Highest rated (S-CAT-04). */
export function SortLinks({ params, pathname }: { params: CatalogueParams; pathname: string }) {
  const t = useTranslations('catalogue');
  const options = [
    { value: 'newest', label: t('sortNewest') },
    { value: 'rating', label: t('sortRating') },
  ] as const;
  return (
    <nav aria-label={t('sortLabel')} className="flex items-center gap-2">
      <span aria-hidden="true" className="hidden text-sm text-text-muted sm:inline">
        {t('sortLabel')}
      </span>
      <ul className="inline-flex rounded-control bg-surface-muted p-[3px]">
        {options.map((option) => {
          const active = option.value === params.sort;
          return (
            <li key={option.value}>
              <Link
                href={catalogueHref(pathname, { ...params, sort: option.value, page: 1 })}
                aria-current={active ? 'true' : undefined}
                scroll={false}
                className={cn(
                  'inline-flex min-h-9 items-center rounded-[6px] px-3 text-sm font-medium transition-colors',
                  active
                    ? 'bg-surface text-text shadow-[0_1px_2px_rgb(11_18_32/0.08),0_0_0_1px_rgb(11_18_32/0.04)]'
                    : 'text-text-muted hover:text-text',
                )}
              >
                {option.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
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
    'inline-flex min-h-11 items-center gap-1 rounded-control border border-border bg-surface px-3.5 text-sm font-medium hover:bg-surface-muted md:min-h-10';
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
                    ? 'bg-text text-surface'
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
