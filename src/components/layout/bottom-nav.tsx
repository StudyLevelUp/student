'use client';

import { useAuth } from '@/api/auth';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { BookOpen, House, LogIn, UserRound, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { loginHref } from '@/shared/lib/return-to';

interface Item {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
}

/** Phones only: Home, My Courses, Profile (visitors: Home, Log in). */
export function BottomNav() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const { status } = useAuth();

  const home: Item = { href: '/', label: t('home'), icon: House, active: pathname === '/' };
  const items: Item[] =
    status === 'authenticated'
      ? [
          home,
          {
            href: '/my-courses',
            label: t('myCourses'),
            icon: BookOpen,
            active: pathname.startsWith('/my-courses'),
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
      <ul className="mx-auto flex max-w-md">
        {items.map(({ href, label, icon: Icon, active }) => (
          <li key={label} className="flex-1">
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors',
                active ? 'text-primary-hover' : 'text-text-muted hover:text-text',
              )}
            >
              <Icon aria-hidden="true" className={cn('size-6', active && 'stroke-[2.25]')} />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
