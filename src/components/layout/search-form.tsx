'use client';

import { getPathname } from '@/i18n/navigation';
import { Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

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

  // "/" anywhere (outside a text field) jumps to the search box.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const box = document.getElementById('site-search');
      if (!(box instanceof HTMLInputElement) || box.offsetParent === null) return;
      event.preventDefault();
      box.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <form action={action} method="get" role="search" className="relative w-full max-w-sm">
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
        aria-keyshortcuts="/"
        className="peer min-h-11 w-full rounded-full border border-transparent bg-background pr-10 pl-10 text-base text-text transition-colors placeholder:text-text-muted hover:border-border-strong focus-visible:border-primary focus-visible:bg-surface focus-visible:outline-2 focus-visible:outline-primary/25 md:min-h-10 md:text-ui"
      />
      <kbd
        aria-hidden="true"
        title={t('searchShortcut')}
        className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-[5px] border border-border bg-surface px-1.5 font-sans text-xs leading-5 text-text-muted peer-focus-visible:hidden lg:block"
      >
        /
      </kbd>
    </form>
  );
}

/** Same box without the current query, while search params are not available yet. */
export function SearchFormFallback() {
  return <SearchFormView defaultValue="" />;
}
