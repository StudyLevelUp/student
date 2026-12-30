'use client';

import { useAuth } from '@/api/auth';
import { useMyCourses } from '@/components/catalogue/home-queries';
import { brand } from '@/config/brand';
import { Link, usePathname } from '@/i18n/navigation';
import { Logo } from '@/ui/components/logo';
import { cn } from '@/ui/lib/utils';
import { BookOpen, CirclePlay, House, Receipt, UserRound, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { AccountMenu } from './account-controls';
import { SearchForm, SearchFormFallback } from './search-form';

interface Item {
  href: string;
  label: 'home' | 'courses' | 'myCourses' | 'orders' | 'profile';
  icon: LucideIcon;
  /** Pages that belong to this item. */
  match: RegExp;
}

const ITEMS: Item[] = [
  { href: '/', label: 'home', icon: House, match: /^\/$/ },
  {
    href: '/courses',
    label: 'courses',
    icon: BookOpen,
    match: /^\/(courses|checkout|tutors)(\/|$)/,
  },
  {
    href: '/my-courses',
    label: 'myCourses',
    icon: CirclePlay,
    match: /^\/(my-courses|learn|quiz)(\/|$)/,
  },
  { href: '/orders', label: 'orders', icon: Receipt, match: /^\/orders(\/|$)/ },
  { href: '/profile', label: 'profile', icon: UserRound, match: /^\/profile(\/|$)/ },
];

/**
 * Side menu for signed-in students on wide screens, the same as the Tutor
 * App's: logo, search, pages, and the account row at its foot. Shown with the
 * `side:` variant (globals.css); everyone else has the top bar.
 */
export function SideBar() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const { status } = useAuth();
  const courseCount = useMyCourses().data?.length;

  return (
    <aside className="side:flex fixed inset-y-0 left-0 z-30 hidden w-62 flex-col overflow-y-auto px-4 pt-6 pb-5">
      <div className="px-3 pb-4">
        <Link
          href="/"
          aria-label={brand.apps.student}
          className="inline-flex min-h-11 items-center rounded-control"
        >
          <Logo name={brand.name} className="[&>span]:text-lg [&>svg]:size-8" />
        </Link>
      </div>
      <div className="pb-4">
        <Suspense fallback={<SearchFormFallback placement="side" />}>
          <SearchForm placement="side" />
        </Suspense>
      </div>
      <nav aria-label={t('main')} className="flex-1">
        <ul className="flex flex-col gap-0.5">
          {ITEMS.map(({ href, label, icon: Icon, match }) => {
            const active = match.test(pathname);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex min-h-11 items-center gap-3 overflow-hidden rounded-inner px-3 text-sm transition-colors',
                    active
                      ? 'bg-surface-muted font-semibold text-text'
                      : 'text-text-muted hover:bg-surface-muted hover:text-text',
                  )}
                >
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-[3px] bg-highlight"
                    />
                  ) : null}
                  <Icon aria-hidden="true" className="size-[1.125rem]" />
                  <span className="flex-1">{t(label)}</span>
                  {label === 'myCourses' && courseCount ? (
                    <span className="text-xs font-normal tabular-nums">{courseCount}</span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-4 min-h-14 border-t border-border pt-2">
        {status === 'authenticated' ? <AccountMenu variant="side" /> : null}
      </div>
    </aside>
  );
}
