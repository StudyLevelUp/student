'use client';

import { useAuth } from '@/api/auth';
import { useRouter } from '@/i18n/navigation';
import { useEffect } from 'react';

/**
 * Log in / register are pointless when already signed in: go where the
 * student was heading, in the language they are using now. English is the
 * default; the profile's saved language (which the API defaults to Sinhala)
 * does not switch it, only the language switcher does.
 */
export function useRedirectIfSignedIn(returnTo: string): void {
  const { status } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (status !== 'authenticated') return;
    router.replace(returnTo);
  }, [status, router, returnTo]);
}
