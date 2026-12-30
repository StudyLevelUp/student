import { useTranslations } from 'next-intl';
import { Suspense, type ReactNode } from 'react';
import { BottomNav } from '@/components/layout/bottom-nav';
import { OfflineBanner } from '@/components/layout/offline-banner';
import { SideBar } from '@/components/layout/side-bar';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';

/** Browsing layout: header (a side menu for signed-in students on wide
 * screens), content, footer (visitors only), and the bottom bar on phones. */
export default function MainLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('common');
  return (
    <div className="group/site side:pl-62 flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('skipToContent')}
      </a>
      <SiteHeader />
      <SideBar />
      <OfflineBanner />
      <main
        id="main"
        tabIndex={-1}
        className="signed-in:pb-[calc(6rem+env(safe-area-inset-bottom))] signed-in:md:pb-14 flex-1 focus:outline-none"
      >
        {children}
      </main>
      <Suspense fallback={null}>
        <SiteFooter />
      </Suspense>
      <BottomNav />
    </div>
  );
}
