'use client';

import { useAuth } from '@/api/auth';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { LanguageSwitch } from '@/ui/components/language-switch';
import { hasLocale, useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';
import { useProfileApi } from '@/api/profile';

/**
 * Sinhala / English switch wired to the locale-aware router (keeps the
 * current page). A signed-in student's choice is also saved to their
 * profile (S-PRO-04), so it follows them to other devices.
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations('language');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const profile = useProfileApi();
  const { updateUser, user } = useAuth();
  const [pending, startTransition] = useTransition();

  return (
    <LanguageSwitch
      className={className}
      label={t('label')}
      value={locale}
      disabled={pending}
      options={routing.locales.map((value) => ({ value, label: t(value) }))}
      onChange={(next) => {
        if (!hasLocale(routing.locales, next)) return;
        if (user?.role === 'STUDENT') {
          const preferredLanguage = next === 'en' ? 'EN' : 'SI';
          updateUser({ ...user, preferredLanguage });
          // Best effort: the page still switches if this fails.
          profile.update({ preferredLanguage }).catch(() => undefined);
        }
        // Read at click time (not useSearchParams), so static pages need no Suspense.
        const query = window.location.search;
        startTransition(() => {
          router.replace(`${pathname}${query}`, { locale: next });
        });
      }}
    />
  );
}
