'use client';

import { useAuth } from '@/api/auth';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { LanguageSwitch } from '@/ui/components/language-switch';
import { cn } from '@/ui/lib/utils';
import { Languages } from 'lucide-react';
import { hasLocale, useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';
import { useProfileApi } from '@/api/profile';

/**
 * Changes the language with the locale-aware router (keeps the current page).
 * A signed-in student's choice is also saved to their profile (S-PRO-04), so
 * it follows them to other devices.
 */
export function useChangeLanguage() {
  const t = useTranslations('language');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const profile = useProfileApi();
  const { updateUser, user } = useAuth();
  const [pending, startTransition] = useTransition();
  const next = routing.locales.find((value) => value !== locale) ?? locale;

  const change = (value: string) => {
    if (!hasLocale(routing.locales, value)) return;
    if (user?.role === 'STUDENT') {
      const preferredLanguage = value === 'en' ? 'EN' : 'SI';
      updateUser({ ...user, preferredLanguage });
      // Best effort: the page still switches if this fails.
      profile.update({ preferredLanguage }).catch(() => undefined);
    }
    // Read at click time (not useSearchParams), so static pages need no Suspense.
    const query = window.location.search;
    startTransition(() => {
      router.replace(`${pathname}${query}`, { locale: value });
    });
  };
  /** `next` is the other language, named in that language by `nextLabel`. */
  return { change, pending, next, nextLabel: t(next) };
}

/** Sinhala / English. `toggle` is the compact form: one button naming the other language. */
export function LanguageSwitcher({
  className,
  variant = 'switch',
}: {
  className?: string;
  variant?: 'switch' | 'toggle';
}) {
  const t = useTranslations('language');
  const locale = useLocale();
  const { change, pending, next, nextLabel } = useChangeLanguage();

  if (variant === 'toggle') {
    return (
      <button
        type="button"
        disabled={pending}
        aria-label={t('switchTo', { language: nextLabel })}
        onClick={() => {
          change(next);
        }}
        className={cn(
          'inline-flex min-h-11 items-center gap-1.5 rounded-control px-2.5 text-sm font-medium text-text-muted transition-colors hover:bg-surface-muted hover:text-text disabled:opacity-60',
          className,
        )}
      >
        <Languages aria-hidden="true" className="size-4" />
        <span lang={next}>{nextLabel}</span>
      </button>
    );
  }

  return (
    <LanguageSwitch
      className={className}
      label={t('label')}
      value={locale}
      disabled={pending}
      options={routing.locales.map((value) => ({ value, label: t(value) }))}
      onChange={change}
    />
  );
}
