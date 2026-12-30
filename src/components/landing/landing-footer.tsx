import type { SubjectDto } from '@/api/catalog';
import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { catalogueHref } from '@/lib/catalogue-params';
import { routes } from '@/lib/routes';
import { subjectName } from '@/shared/lib/format';
import { Button } from '@/ui/components/button';
import { Logo } from '@/ui/components/logo';
import { cn } from '@/ui/lib/utils';
import { getLocale, getTranslations } from 'next-intl/server';
import { column } from './parts';

/** The black band that closes the front page. */
export async function ClosingBand() {
  const t = await getTranslations('landing.closing');
  return (
    <section className="bg-primary text-on-primary">
      <div className={cn(column, 'flex flex-col items-center gap-6 py-14 text-center md:py-18')}>
        <h2 className="text-[2rem] leading-tight font-semibold tracking-[-0.035em] text-on-primary md:text-[2.5rem]">
          {t('title')}
        </h2>
        <Button
          asChild
          size="lg"
          className="min-h-13 bg-surface px-7 text-text hover:bg-primary-soft active:bg-primary-soft md:min-h-13"
        >
          <Link href="/register">{t('register')}</Link>
        </Button>
      </div>
    </section>
  );
}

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

/** The front page's own footer, in place of the one-line footer of other pages. */
export async function LandingFooter({ subjects }: { subjects: readonly SubjectDto[] }) {
  const t = await getTranslations();
  const locale = await getLocale();
  return (
    <div
      role="contentinfo"
      className="border-t border-border bg-surface-muted pb-[calc(4rem+env(safe-area-inset-bottom))] text-sm md:pb-0"
    >
      <div className={cn(column, 'flex flex-col gap-8 pt-12 pb-6')}>
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          <div className="col-span-2 flex flex-col gap-3 lg:col-span-1">
            <Logo name={brand.name} />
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
    </div>
  );
}
