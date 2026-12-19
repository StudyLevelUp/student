'use client';

import { useAuth } from '@/api/auth';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { useTranslations } from 'next-intl';

/** Desktop links next to the logo; My Courses only for signed-in students. */
export function HeaderNavLinks() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const { status } = useAuth();

  const links = [
    { href: '/', label: t('home'), active: pathname === '/' },
    { href: '/courses', label: t('courses'), active: pathname === '/courses' },
    ...(status === 'authenticated'
      ? [
          {
            href: '/my-courses',
            label: t('myCourses'),
            active: pathname.startsWith('/my-courses'),
          },
        ]
      : []),
  ];

  return (
    <nav aria-label={t('main')} className="hidden md:block">
      <ul className="flex items-center gap-1">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={link.active ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-10 items-center rounded-control px-3 font-medium transition-colors hover:bg-surface-muted md:text-ui',
                link.active ? 'bg-surface-muted text-text' : 'text-text-muted hover:text-text',
              )}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
