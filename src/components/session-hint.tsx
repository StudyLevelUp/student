'use client';

import { useAuth } from '@/api/auth';
import { useEffect } from 'react';
import { readSessionHint, writeSessionHint } from '@/lib/session-hint';

/**
 * Keeps the signed-in hint cookie in step with the session. Logging in and out
 * set it themselves (see useFreshPage); this corrects one that was wrong when
 * the page opened, and loads the page again so nothing fetched for the other
 * kind of user stays in the browser.
 */
export function SessionHint() {
  const { status } = useAuth();

  useEffect(() => {
    if (status === 'restoring') return;
    const signedIn = status === 'authenticated';
    if (signedIn === readSessionHint()) return;
    writeSessionHint(signedIn);
    // Cookies may be blocked: then loading again would never end.
    if (signedIn === readSessionHint()) window.location.reload();
  }, [status]);

  // Going back to a page the browser kept from before a log in or log out.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener('pageshow', onShow);
    return () => {
      window.removeEventListener('pageshow', onShow);
    };
  }, []);

  return null;
}
