import type { SubjectDto } from '@/api/catalog';
import { Link } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { catalogueHref, type CatalogueParams } from '@/lib/catalogue-params';
import { subjectName } from '@/shared/lib/format';

const chip =
  'inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm md:min-h-9 font-medium whitespace-nowrap transition-colors duration-150';

/** Subject filter chips (S-CAT-02). Plain links: they work before JavaScript loads. */
export function SubjectChips({
  subjects,
  params,
  pathname,
}: {
  subjects: readonly SubjectDto[];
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
      <span aria-hidden="true" className="text-sm text-text-muted">
        {t('sortLabel')}
      </span>
      <ul className="inline-flex rounded-control border border-border bg-surface p-0.5">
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
                  active ? 'bg-surface-muted text-text' : 'text-text-muted hover:text-text',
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
  const link =
    'inline-flex min-h-11 items-center gap-1 rounded-control border border-border bg-surface px-4 font-medium hover:bg-surface-muted';
  return (
    <nav aria-label={t('pagination')} className="flex items-center justify-between gap-3 pt-2">
      {params.page > 1 ? (
        <Link href={catalogueHref(pathname, { ...params, page: params.page - 1 })} className={link}>
          <ChevronLeft aria-hidden="true" className="size-4" />
          {t('previousPage')}
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-text-muted">
        {t('pageOf', { page: params.page, total: totalPages })}
      </span>
      {params.page < totalPages ? (
        <Link href={catalogueHref(pathname, { ...params, page: params.page + 1 })} className={link}>
          {t('nextPage')}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
