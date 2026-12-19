import { subjectName } from '@/shared/lib/format';
import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/ui/components/logo';
import { ArrowUp, Mail } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { getSubjects } from '@/lib/server-api';

const linkClass =
  'inline-flex min-h-10 items-center text-white/70 underline-offset-4 transition-colors hover:text-white hover:underline md:min-h-8';

function LinkGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      <ul className="flex flex-col">{children}</ul>
    </div>
  );
}

/**
 * The site's closing frame: who Sisu is and how to reach it, the subjects,
 * the ways in, and the small print. Dark, so it ends every page the same way.
 */
export async function SiteFooter() {
  const t = await getTranslations('footer');
  const locale = await getLocale();
  // The footer must render even when the catalogue is unreachable.
  const subjects = await getSubjects().catch(() => []);
  const tagline = locale === 'en' ? brand.tagline.en : brand.tagline.si;

  return (
    <footer
      aria-label={t('label')}
      className="mt-16 bg-stage pb-20 text-white/70 md:pb-0 [&_:focus-visible]:outline-white"
    >
      <div className="mx-auto max-w-[1200px] px-4 pt-14 pb-8 md:px-6">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <div className="col-span-2 flex max-w-sm flex-col gap-4 md:col-span-3 lg:col-span-1">
            <Link href="/" className="self-start rounded-control text-white">
              <Logo name={brand.name} tone="inverted" />
            </Link>
            <p className="leading-relaxed">{tagline}</p>
            <a href={`mailto:${brand.supportEmail}`} className={`${linkClass} gap-2 self-start`}>
              <Mail aria-hidden="true" className="size-4" />
              {brand.supportEmail}
            </a>
          </div>

          <LinkGroup title={t('subjects')}>
            {subjects.map((subject) => (
              <li key={subject.id}>
                <Link href={`/courses?subject=${String(subject.id)}`} className={linkClass}>
                  {subjectName(subject, locale)}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/courses" className={linkClass}>
                {t('allCourses')}
              </Link>
            </li>
          </LinkGroup>

          <LinkGroup title={t('getStarted')}>
            <li>
              <Link href="/register" className={linkClass}>
                {t('register')}
              </Link>
            </li>
            <li>
              <Link href="/login" className={linkClass}>
                {t('logIn')}
              </Link>
            </li>
          </LinkGroup>

          <LinkGroup title={brand.name}>
            <li>
              <Link href="/about" className={linkClass}>
                {t('about')}
              </Link>
            </li>
            <li>
              <a href={`mailto:${brand.supportEmail}`} className={linkClass}>
                {t('contact')}
              </a>
            </li>
            <li>
              <Link href="/privacy" className={linkClass}>
                {t('privacy')}
              </Link>
            </li>
            <li>
              <Link href="/terms" className={linkClass}>
                {t('terms')}
              </Link>
            </li>
          </LinkGroup>
        </div>

        <div className="mt-12 flex flex-col-reverse gap-4 border-t border-white/10 pt-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>{t('copyright', { year: new Date().getFullYear(), name: brand.name })}</p>
          <a href="#main" className={`${linkClass} gap-1.5 self-start sm:self-auto`}>
            <ArrowUp aria-hidden="true" className="size-4" />
            {t('backToTop')}
          </a>
        </div>
      </div>
    </footer>
  );
}
