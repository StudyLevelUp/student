import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/ui/components/logo';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/components/language-switcher';

/** Signed-out pages: logo, form, then help and language, in one centred column. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[32rem] flex-col px-4 py-6 md:py-9">
      <header className="flex justify-center">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center"
          aria-label={brand.apps.student}
        >
          <Logo name={brand.name} />
        </Link>
      </header>
      <main id="main" className="flex flex-1 py-8">
        {children}
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-3 text-sm md:px-10">
        <a
          href={`mailto:${brand.supportEmail}`}
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          {brand.supportEmail}
        </a>
        <LanguageSwitcher variant="toggle" className="-mr-2.5 text-text" />
      </footer>
    </div>
  );
}
