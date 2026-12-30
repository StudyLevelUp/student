import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';

const linkClass =
  'inline-flex min-h-11 items-center underline-offset-4 transition-colors hover:text-text hover:underline';

/** One quiet line at the end of every page. The visitors' front page has its own, fuller footer. */
export function SiteFooter() {
  const t = useTranslations('footer');
  return (
    <footer className="mt-14 border-t border-border pb-[calc(4rem+env(safe-area-inset-bottom))] text-sm text-text-muted group-has-[[data-landing]]/site:hidden md:pb-0">
      <div className="mx-auto flex max-w-[1152px] flex-col gap-x-6 gap-y-1 px-4 py-5 md:flex-row md:flex-wrap md:items-center md:justify-between md:px-8">
        <p>{t('copyright', { year: new Date().getFullYear(), name: brand.name })}</p>
        <nav aria-label={t('label')} className="flex flex-wrap gap-x-6">
          <Link href="/about" className={linkClass}>
            {t('about')}
          </Link>
          <a href={`mailto:${brand.supportEmail}`} className={linkClass}>
            {t('contact')}
          </a>
          <Link href="/privacy" className={linkClass}>
            {t('privacy')}
          </Link>
          <Link href="/terms" className={linkClass}>
            {t('terms')}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
