import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/ui/components/logo';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { LanguageSwitcher } from '@/components/language-switcher';
import { AccountControls } from './account-controls';
import { HeaderNavLinks } from './header-nav-links';
import { SearchForm, SearchFormFallback } from './search-form';

/**
 * Top bar. Phones: logo, search icon, language switch (navigation is in the
 * bottom bar). Desktop: logo, links, search box, language switch, account.
 */
export function SiteHeader() {
  const t = useTranslations('nav');
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-3 px-4 md:px-6">
        <Link href="/" className="shrink-0 rounded-control" aria-label={brand.apps.student}>
          <Logo name={brand.name} />
        </Link>
        <HeaderNavLinks />
        <div className="hidden flex-1 justify-center md:flex">
          <Suspense fallback={<SearchFormFallback />}>
            <SearchForm />
          </Suspense>
        </div>
        <div className="ml-auto flex items-center gap-1 sm:gap-2 md:ml-0">
          <Link
            href="/search"
            aria-label={t('search')}
            className="inline-flex size-11 items-center justify-center rounded-full text-text hover:bg-surface-muted md:hidden"
          >
            <Search aria-hidden="true" className="size-5" />
          </Link>
          <LanguageSwitcher />
          <AccountControls />
        </div>
      </div>
    </header>
  );
}
