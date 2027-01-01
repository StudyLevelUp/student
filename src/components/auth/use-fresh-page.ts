'use client';

import { getPathname } from '@/i18n/navigation';
import { useLocale } from 'next-intl';
import { useCallback } from 'react';

/**
 * Opens a page with a full load. Use it whenever the user changes (log in, log
 * out): `/` is the front page for guests and their own Home for students, and
 * the router can show an empty screen when it holds one and receives the other.
 * Set the hint first (writeSessionHint), so the server sends the right one.
 */
export function useFreshPage(): (href: string) => void {
  const locale = useLocale();
  return useCallback(
    (href) => {
      window.location.replace(getPathname({ href, locale }));
    },
    [locale],
  );
}
