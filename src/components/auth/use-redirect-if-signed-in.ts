'use client';

import { useAuth } from '@/api/auth';
import { useRouter } from '@/i18n/navigation';
import { useEffect } from 'react';

/**
 * Log in / register are pointless when already signed in: go where the
 * student was heading, in the language saved to their profile (S-PRO-04).
 */
export function useRedirectIfSignedIn(returnTo: string): void {
  const { status, user } = useAuth();
  const router = useRouter();
  const language = user?.preferredLanguage;
  useEffect(() => {
    if (status !== 'authenticated') return;
    router.replace(returnTo, language ? { locale: language === 'EN' ? 'en' : 'si' } : undefined);
  }, [status, router, returnTo, language]);
}
