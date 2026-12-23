'use client';

import type { SubjectDto } from '@/api/catalog';
import { useAuth } from '@/api/auth';
import { Link, usePathname } from '@/i18n/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { subjectName } from '@/shared/lib/format';
import { subjectVisual } from '@/shared/lib/subject-visual';
import { cn } from '@/ui/lib/utils';
import { ChevronDown } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

/** A header link: the current page is marked by a sapphire line under it. */
const linkClass = (active: boolean) =>
  cn(
    'relative inline-flex min-h-10 items-center gap-1 rounded-control px-3 font-medium transition-colors md:text-ui',
    'after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:transition-colors',
    active
      ? 'text-text after:bg-primary'
      : 'text-text-muted after:bg-transparent hover:bg-surface-muted hover:text-text',
  );

/** The subjects, each opening the catalogue filtered to it. */
function SubjectsMenu({ subjects }: { subjects: readonly SubjectDto[] }) {
  const t = useTranslations('nav');
  const locale = useLocale();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          linkClass(false),
          'group data-[state=open]:bg-surface-muted data-[state=open]:text-text',
        )}
      >
        {t('subjects')}
        <ChevronDown
          aria-hidden="true"
          className="size-4 transition-transform duration-150 group-data-[state=open]:rotate-180"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60 p-1">
        {subjects.map((subject) => (
          <DropdownMenuItem key={subject.id} asChild className="gap-2.5 px-3 py-2">
            <Link href={`/courses?subject=${String(subject.id)}`}>
              <span
                aria-hidden="true"
                className={cn(
                  'size-2 shrink-0 rounded-full',
                  subjectVisual(subject.code).className,
                )}
              />
              {subjectName(subject, locale)}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="px-3 py-2 text-text-muted">
          <Link href="/courses">{t('allCourses')}</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Desktop links next to the logo; My Courses only for signed-in students. */
export function HeaderNavLinks({ subjects }: { subjects: readonly SubjectDto[] }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const { status } = useAuth();

  const links = [
    { href: '/', label: t('home'), active: pathname === '/' },
    { href: '/courses', label: t('courses'), active: pathname.startsWith('/courses') },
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
      <ul className="flex items-center gap-0.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={link.active ? 'page' : undefined}
              className={linkClass(link.active)}
            >
              {link.label}
            </Link>
          </li>
        ))}
        {subjects.length > 0 ? (
          <li className="hidden lg:block">
            <SubjectsMenu subjects={subjects} />
          </li>
        ) : null}
      </ul>
    </nav>
  );
}
