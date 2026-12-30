'use client';

import { useAuth } from '@/api/auth';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { CirclePlay, House, LogIn, Search, UserRound, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { loginHref } from '@/shared/lib/return-to';

interface Item {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
}

/** Phones only: Home, Courses, My courses, Profile (visitors: Home, Courses, Log in). */
export function BottomNav() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const { status } = useAuth();

  const home: Item = { href: '/', label: t('home'), icon: House, active: pathname === '/' };
  const courses: Item = {
    href: '/courses',
    label: t('courses'),
    icon: Search,
    active: /^\/(courses|checkout|tutors|search)/.test(pathname),
  };
  const items: Item[] =
    status === 'authenticated'
      ? [
          home,
          courses,
          {
            href: '/my-courses',
            label: t('myCourses'),
            icon: CirclePlay,
            active: /^\/(my-courses|learn|quiz)/.test(pathname),
          },
          {
            href: '/profile',
            label: t('profile'),
            icon: UserRound,
            active: pathname.startsWith('/profile'),
          },
        ]
      : [
          home,
          courses,
          {
            href:
              pathname === '/login' || pathname === '/register' ? '/login' : loginHref(pathname),
            label: t('logIn'),
            icon: LogIn,
            active: pathname === '/login' || pathname === '/register',
          },
        ];

  return (
    <nav
      aria-label={t('main')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex px-1">
        {items.map(({ href, label, icon: Icon, active }) => (
          <li key={label} className="flex-1">
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-15 flex-col items-center justify-center gap-1 border-t-[3px] text-xs transition-colors',
                active
                  ? 'border-highlight font-semibold text-text'
                  : 'border-transparent text-text-muted hover:text-text',
              )}
            >
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
