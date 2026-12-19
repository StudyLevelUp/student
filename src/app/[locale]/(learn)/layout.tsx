import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { OfflineBanner } from '@/components/layout/offline-banner';

/**
 * Learning layout: the player gets the whole screen, without the site
 * header, footer or bottom bar. The player draws its own top bar.
 */
export default function LearnLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('common');
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('skipToContent')}
      </a>
      <OfflineBanner />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col focus:outline-none">
        {children}
      </main>
    </div>
  );
}
