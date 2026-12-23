import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/ui/components/logo';
import { Search } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { LanguageSwitcher } from '@/components/language-switcher';
import { getSubjects } from '@/lib/server-api';
import { AccountControls } from './account-controls';
import { HeaderNavLinks } from './header-nav-links';
import { SearchForm, SearchFormFallback } from './search-form';

/**
 * Top bar. Phones: logo, search, language, and Register for visitors
 * (navigation is in the bottom bar). Desktop: logo, links with the Subjects
 * menu, search ("/" to focus), language, account.
 */
export async function SiteHeader() {
  const t = await getTranslations('nav');
  // The header must render even when the catalogue is unreachable.
  const subjects = await getSubjects().catch(() => []);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-2 px-4 md:gap-6 md:px-6">
        <Link href="/" className="shrink-0 rounded-control" aria-label={brand.apps.student}>
          <Logo name={brand.name} />
        </Link>
        <HeaderNavLinks subjects={subjects} />
        <div className="hidden min-w-0 flex-1 justify-end md:flex lg:justify-center">
          <Suspense fallback={<SearchFormFallback />}>
            <SearchForm />
          </Suspense>
        </div>
        <div className="ml-auto flex items-center gap-1 md:ml-0 md:gap-2">
          <Link
            href="/search"
            aria-label={t('search')}
            className="inline-flex size-11 items-center justify-center rounded-full text-text hover:bg-surface-muted md:hidden"
          >
            <Search aria-hidden="true" className="size-5" />
          </Link>
          <LanguageSwitcher variant="toggle" />
          <AccountControls />
        </div>
      </div>
    </header>
  );
}
