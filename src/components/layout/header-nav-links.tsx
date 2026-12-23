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
import { ArrowRight, ChevronDown } from 'lucide-react';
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
  const other = locale === 'en' ? 'si' : 'en';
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
      <DropdownMenuContent align="start" className="w-72 p-1.5">
        {subjects.map((subject) => {
          const { icon: Icon } = subjectVisual(subject.code);
          return (
            <DropdownMenuItem key={subject.id} asChild className="gap-3 py-2">
              <Link href={`/courses?subject=${String(subject.id)}`}>
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-control bg-primary-soft">
                  <Icon aria-hidden="true" className="size-4 text-primary" />
                </span>
                <span className="flex min-w-0 flex-col leading-snug">
                  <span className="font-medium text-text">{subjectName(subject, locale)}</span>
                  <span className="text-xs text-text-muted">{subjectName(subject, other)}</span>
                </span>
              </Link>
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="py-2 font-semibold text-primary">
          <Link href="/courses">
            {t('allCourses')}
            <ArrowRight aria-hidden="true" className="ml-auto size-4" />
          </Link>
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
