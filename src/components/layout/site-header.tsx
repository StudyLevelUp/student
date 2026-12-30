import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/ui/components/logo';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { AccountControls } from './account-controls';
import { HeaderNavLinks } from './header-nav-links';
import { SearchForm, SearchFormFallback } from './search-form';

/**
 * Top bar. Desktop: logo, links, search ("/" to focus), account. Phones: logo
 * and search (navigation is in the bottom bar). Signed-in students find the
 * language in the account menu; visitors have it here.
 */
export function SiteHeader() {
  const t = useTranslations('nav');
  return (
    <header className="side:hidden sticky top-0 z-40 border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-[1152px] items-center gap-2 px-4 group-has-[[data-landing]]/site:max-w-[1408px] md:gap-7 md:px-8">
        <Link
          href="/"
          className="inline-flex shrink-0 items-center rounded-control"
          aria-label={brand.apps.student}
        >
          <Logo name={brand.name} className="[&>span]:text-lg [&>svg]:size-[1.875rem]" />
        </Link>
        <HeaderNavLinks />
        <div className="ml-auto hidden min-w-0 flex-1 justify-end md:flex">
          <Suspense fallback={<SearchFormFallback />}>
            <SearchForm />
          </Suspense>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0 md:gap-2">
          <Link
            href="/search"
            aria-label={t('search')}
            className="inline-flex size-11 items-center justify-center rounded-control hover:bg-surface-muted md:hidden"
          >
            <Search aria-hidden="true" className="size-5" />
          </Link>
          <AccountControls />
        </div>
      </div>
    </header>
  );
}
