'use client';

import { useAuth } from '@/api/auth';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useEffect } from 'react';
import { SESSION_HINT_COOKIE, SESSION_HINT_MAX_AGE } from '@/lib/session-hint';

function hasHint(): boolean {
  return document.cookie.split('; ').some((part) => part === `${SESSION_HINT_COOKIE}=1`);
}

/**
 * Keeps the signed-in hint cookie in step with the session. When it changes
 * on Home, the page is fetched again so guests see the landing page and
 * students see their own Home.
 */
export function SessionHint() {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === 'restoring') return;
    const signedIn = status === 'authenticated';
    if (signedIn === hasHint()) return;
    document.cookie = signedIn
      ? `${SESSION_HINT_COOKIE}=1; Path=/; Max-Age=${String(SESSION_HINT_MAX_AGE)}; SameSite=Lax`
      : `${SESSION_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
    if (pathname === '/') router.refresh();
  }, [status, pathname, router]);

  return null;
}
