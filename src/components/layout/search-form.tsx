'use client';

import { getPathname, usePathname } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

/** The top bar and the side menu are both in the page, one of them hidden: each box has its own id. */
const SEARCH_ID = { header: 'site-search', side: 'side-search' } as const;
type Placement = keyof typeof SEARCH_ID;

/**
 * Search box. A plain GET form to /search, so it works before JavaScript
 * loads; on the search page it shows the current query.
 *
 * Where the page has its own big search (the landing page's hero), this box
 * steps aside while that one is on screen and comes back once it scrolls away,
 * so there are never two search boxes in view.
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
  const pathname = usePathname();
  // Start hidden on Home, where the visitors' landing page has the hero search.
  const [heroInView, setHeroInView] = useState(placement === 'header' && pathname === '/');

  useEffect(() => {
    const hero = document.getElementById('landing-search')?.closest('form');
    // Below the 64 px sticky header counts as out of view.
    const observer = new IntersectionObserver(
      ([entry]) => {
        setHeroInView(entry?.isIntersecting ?? false);
      },
      { rootMargin: '-64px 0px 0px 0px' },
    );
    if (hero) observer.observe(hero);
    else
      queueMicrotask(() => {
        setHeroInView(false);
      });
    return () => {
      observer.disconnect();
    };
  }, [pathname]);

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
      const box = [...Object.values(SEARCH_ID), 'landing-search']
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
    <form
      action={action}
      method="get"
      role="search"
      className={cn(
        'relative w-full transition-[opacity,visibility] duration-200 ease-calm md:max-w-[22.5rem]',
        heroInView && 'invisible opacity-0',
      )}
    >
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
        placeholder={t(placement === 'side' ? 'search' : 'searchPlaceholder')}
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
