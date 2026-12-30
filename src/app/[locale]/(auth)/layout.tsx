import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { BrandPanel } from '@/shared/components/auth-shell';
import { Logo } from '@/ui/components/logo';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/components/language-switcher';

/** Signed-out pages: logo, form and language on the left, the dark lesson drawing on the right. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex min-w-0 flex-col px-4 py-6 md:px-8 md:py-9">
        <header>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center"
            aria-label={brand.apps.student}
          >
            <Logo name={brand.name} className="[&>span]:not-sr-only [&>svg]:size-8" />
          </Link>
        </header>
        <main id="main" className="flex flex-1">
          {children}
        </main>
        <footer className="mx-auto flex w-full max-w-[25rem] flex-wrap items-center justify-between gap-3 text-sm">
          <a
            href={`mailto:${brand.supportEmail}`}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {brand.supportEmail}
          </a>
          <LanguageSwitcher variant="toggle" className="-mr-2.5 text-text" />
        </footer>
      </div>
      <BrandPanel />
    </div>
  );
}
