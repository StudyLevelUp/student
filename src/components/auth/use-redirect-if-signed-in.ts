'use client';

import { useAuth } from '@/api/auth';
import { writeSessionHint } from '@/lib/session-hint';
import { useEffect } from 'react';
import { useFreshPage } from './use-fresh-page';

/**
 * Log in / register are pointless when already signed in: go where the
 * student was heading, in the language they are using now. English is the
 * default; the profile's saved language (which the API defaults to Sinhala)
 * does not switch it, only the language switcher does.
 * True while that page is opening.
 */
export function useRedirectIfSignedIn(returnTo: string): boolean {
  const { status } = useAuth();
  const openPage = useFreshPage();
  const leaving = status === 'authenticated';
  useEffect(() => {
    if (!leaving) return;
    writeSessionHint(true);
    openPage(returnTo);
  }, [leaving, openPage, returnTo]);
  return leaving;
}
