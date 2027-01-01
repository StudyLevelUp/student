'use client';

import { useAuth } from '@/api/auth';
import { markFeedbackSent } from '@/components/feedback/feedback-prompt';
import { useChangeLanguage } from '@/components/language-switcher';
import { FeedbackDialog } from '@/shared/components/feedback-dialog';
import { useMyCourses } from '@/components/catalogue/home-queries';
import { brand } from '@/config/brand';
import { Link, usePathname } from '@/i18n/navigation';
import { Logo } from '@/ui/components/logo';
import { cn } from '@/ui/lib/utils';
import {
  BookOpen,
  CirclePlay,
  House,
  Languages,
  MessageSquare,
  Receipt,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { AccountMenu } from './account-controls';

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
    match: /^\/(courses|checkout|tutors|search)(\/|$)/,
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

// One measure for the side menus of the three apps: rows 40 px, icons at 28 px, words at 58 px,
// numbers and arrows end at 220 px. The logo and the account row follow the same lines.
const row =
  'relative flex min-h-10 w-full items-center gap-3 overflow-hidden rounded-inner px-3 text-left text-sm transition-colors';
const rowIdle = 'text-text-muted hover:bg-surface-muted hover:text-text';

/** The other language, and feedback: one press each, above the account row. */
function SideActions() {
  const t = useTranslations('nav');
  const tl = useTranslations('language');
  const { change, pending, next, nextLabel } = useChangeLanguage();
  return (
    <div className="mt-4 flex flex-col gap-0.5">
      <button
        type="button"
        disabled={pending}
        aria-label={tl('switchTo', { language: nextLabel })}
        onClick={() => {
          change(next);
        }}
        className={cn(row, rowIdle, 'disabled:opacity-60')}
      >
        <Languages aria-hidden="true" className="size-[1.125rem]" />
        <span lang={next}>{nextLabel}</span>
      </button>
      <FeedbackDialog
        onSent={markFeedbackSent}
        trigger={(open) => (
          <button type="button" onClick={open} className={cn(row, rowIdle)}>
            <MessageSquare aria-hidden="true" className="size-[1.125rem]" />
            {t('feedback')}
          </button>
        )}
      />
    </div>
  );
}

/**
 * Side menu for signed-in students on wide screens, the same as the Tutor
 * App's: logo, pages, then language, feedback and the account row at its foot. Shown with the
 * `side:` variant (globals.css); everyone else has the top bar.
 * Search is on the Courses page there.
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
          <Logo name={brand.name} className="h-5" />
        </Link>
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
                  className={cn(row, active ? 'bg-surface-muted font-semibold text-text' : rowIdle)}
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
      {status === 'authenticated' ? <SideActions /> : null}
      <div className="mt-2 min-h-[3.3125rem] border-t border-border pt-2">
        {status === 'authenticated' ? <AccountMenu variant="side" /> : null}
      </div>
    </aside>
  );
}
