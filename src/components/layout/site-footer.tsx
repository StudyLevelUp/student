import type { SubjectDto } from '@/api/catalog';
import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { catalogueHref } from '@/lib/catalogue-params';
import { routes } from '@/lib/routes';
import { getCourses, getSubjects } from '@/lib/server-api';
import { subjectName } from '@/shared/lib/format';
import { Logo } from '@/ui/components/logo';
import { getLocale, getTranslations } from 'next-intl/server';

interface FooterLink {
  href: string;
  label: string;
}

function LinkColumn({ title, links }: { title: string; links: readonly FooterLink[] }) {
  const style =
    'inline-flex min-h-9 items-center text-text-muted underline-offset-4 hover:text-text hover:underline';
  return (
    <nav aria-label={title}>
      <h2 className="text-base font-semibold">{title}</h2>
      <ul className="mt-2">
        {links.map(({ href, label }) => (
          <li key={href}>
            {href.startsWith('mailto:') ? (
              <a href={href} className={style}>
                {label}
              </a>
            ) : (
              <Link href={href} className={style}>
                {label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Subjects that have courses; none when the API cannot say. */
async function subjectsWithCourses(): Promise<SubjectDto[]> {
  const subjects = await getSubjects().catch(() => []);
  const totals = await Promise.all(
    subjects.map((subject) =>
      getCourses({ page: 1, sort: 'rating', subjectId: subject.id })
        .then((page) => page.meta.total)
        .catch(() => 0),
    ),
  );
  return subjects.filter((_, index) => (totals[index] ?? 0) > 0);
}

/**
 * The footer of every page for visitors. Signed-in students are in an app with
 * its own menu: they have no footer, and find About, Privacy and Terms in the
 * account menu.
 */
export async function SiteFooter() {
  const subjects = await subjectsWithCourses();
  const t = await getTranslations();
  const locale = await getLocale();
  return (
    <footer className="signed-in:hidden mt-14 border-t border-border bg-surface-muted pb-[calc(4rem+env(safe-area-inset-bottom))] text-sm group-has-[[data-landing]]/site:mt-0 md:pb-0">
      <div className="max-w-page mx-auto flex w-full flex-col gap-8 px-4 pt-12 pb-6 md:px-8">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          <div className="col-span-2 flex flex-col gap-3 lg:col-span-1">
            <Logo name={brand.name} className="self-start" />
            <p className="max-w-[34ch] text-text-muted">{t('landing.footer.about')}</p>
          </div>
          <LinkColumn
            title={t('landing.footer.subjects')}
            links={[
              ...subjects.map((subject) => ({
                href: catalogueHref(routes.courses, { subjectId: subject.id }),
                label: subjectName(subject, locale),
              })),
              { href: routes.courses, label: t('landing.footer.allCourses') },
            ]}
          />
          <LinkColumn
            title={t('landing.footer.start')}
            links={[
              { href: '/register', label: t('landing.closing.register') },
              { href: '/login', label: t('nav.logIn') },
            ]}
          />
          <LinkColumn
            title={brand.name}
            links={[
              { href: '/about', label: t('footer.about') },
              { href: `mailto:${brand.supportEmail}`, label: t('footer.contact') },
              { href: '/privacy', label: t('footer.privacy') },
              { href: '/terms', label: t('footer.terms') },
            ]}
          />
        </div>
        <p className="border-t border-border-strong pt-5 text-text-muted">
          {t('footer.copyright', { year: new Date().getFullYear(), name: brand.name })}
        </p>
      </div>
    </footer>
  );
}
