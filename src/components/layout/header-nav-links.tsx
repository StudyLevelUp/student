'use client';

import { useAuth } from '@/api/auth';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { useTranslations } from 'next-intl';

/** Desktop links next to the logo; My courses only for signed-in students. */
export function HeaderNavLinks() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const { status } = useAuth();

  const links = [
    { href: '/', label: t('home'), active: pathname === '/' },
    {
      href: '/courses',
      label: t('courses'),
      active: /^\/(courses|checkout|tutors)/.test(pathname),
    },
    ...(status === 'authenticated'
      ? [
          {
            href: '/my-courses',
            label: t('myCourses'),
            active: /^\/(my-courses|learn|quiz)/.test(pathname),
          },
        ]
      : []),
  ];

  return (
    <nav aria-label={t('main')} className="hidden shrink-0 md:block">
      <ul className="flex items-center gap-6">
        {links.map((link) => (
          <li key={link.href}>
            {/* A yellow line on the bar's edge marks the current page. */}
            <Link
              href={link.href}
              aria-current={link.active ? 'page' : undefined}
              className={cn(
                'inline-flex h-16 items-center border-b-[3px] pt-[3px] text-sm whitespace-nowrap transition-colors',
                link.active
                  ? 'border-highlight font-semibold text-text'
                  : 'border-transparent text-text-muted hover:text-text',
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
