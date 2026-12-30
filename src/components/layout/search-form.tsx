'use client';

import { getPathname } from '@/i18n/navigation';
import { Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

/** The top bar's box and the page's own can both be there, one of them hidden: each has its own id. */
const SEARCH_ID = { header: 'site-search', page: 'page-search' } as const;
type Placement = keyof typeof SEARCH_ID;

/**
 * Search box. A plain GET form to /search, so it works before JavaScript
 * loads; on the search page it shows the current query.
 */
export function SearchForm({
  autoFocus = false,
  placement = 'header',
}: {
  autoFocus?: boolean;
  placement?: Placement;
}) {
  const query = useSearchParams().get('q') ?? '';
  return <SearchFormView defaultValue={query} autoFocus={autoFocus} placement={placement} />;
}

function SearchFormView({
  defaultValue,
  autoFocus,
  placement,
}: {
  defaultValue: string;
  autoFocus?: boolean;
  placement: Placement;
}) {
  const id = SEARCH_ID[placement];
  const t = useTranslations('nav');
  const locale = useLocale();
  const action = getPathname({ href: '/search', locale });
  // "/" anywhere (outside a text field) jumps to the search box in view.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const visible = (element: HTMLElement | null) =>
        element instanceof HTMLInputElement &&
        element.offsetParent !== null &&
        getComputedStyle(element).visibility !== 'hidden';
      const box = Object.values(SEARCH_ID)
        .map((boxId) => document.getElementById(boxId))
        .find(visible);
      if (!box) return;
      event.preventDefault();
      box.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <form action={action} method="get" role="search" className="relative w-full md:max-w-[22.5rem]">
      <label htmlFor={id} className="sr-only">
        {t('search')}
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-[1.125rem] -translate-y-1/2 text-text-muted"
      />
      <input
        id={id}
        key={defaultValue}
        name="q"
        type="search"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        placeholder={t('searchPlaceholder')}
        enterKeyHint="search"
        maxLength={100}
        aria-keyshortcuts="/"
        className="min-h-11 w-full rounded-control border border-border-strong bg-background pr-3 pl-10 text-base text-text transition-colors placeholder:text-text-muted hover:border-text-muted focus-visible:border-primary focus-visible:bg-surface focus-visible:outline-2 focus-visible:outline-primary/25 md:text-sm"
      />
    </form>
  );
}

/** Same box without the current query, while search params are not available yet. */
export function SearchFormFallback({ placement = 'header' }: { placement?: Placement }) {
  return <SearchFormView defaultValue="" placement={placement} />;
}
