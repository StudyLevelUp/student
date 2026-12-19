'use client';

import { getPathname } from '@/i18n/navigation';
import { Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

/**
 * Search box. A plain GET form to /search, so it works before JavaScript
 * loads; on the search page it shows the current query.
 */
export function SearchForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const query = useSearchParams().get('q') ?? '';
  return <SearchFormView defaultValue={query} autoFocus={autoFocus} />;
}

function SearchFormView({
  defaultValue,
  autoFocus,
}: {
  defaultValue: string;
  autoFocus?: boolean;
}) {
  const t = useTranslations('nav');
  const locale = useLocale();
  const action = getPathname({ href: '/search', locale });

  return (
    <form action={action} method="get" role="search" className="relative w-full max-w-md">
      <label htmlFor="site-search" className="sr-only">
        {t('search')}
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-text-muted"
      />
      <input
        id="site-search"
        key={defaultValue}
        name="q"
        type="search"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        placeholder={t('searchPlaceholder')}
        enterKeyHint="search"
        maxLength={100}
        className="min-h-11 w-full rounded-control border border-border bg-surface pr-4 pl-10 text-base text-text placeholder:text-text-muted hover:border-border-strong focus-visible:border-primary focus-visible:bg-surface focus-visible:outline-2 focus-visible:outline-primary/30 md:min-h-10 md:text-ui"
      />
    </form>
  );
}

/** Same box without the current query, while search params are not available yet. */
export function SearchFormFallback() {
  return <SearchFormView defaultValue="" />;
}
