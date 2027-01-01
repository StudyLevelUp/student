'use client';

import { ApiProvider } from '@/api/core';
import { usePathname } from '@/i18n/navigation';
import { Toaster, toast } from '@/ui/components/toaster';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { env } from '@/env';
import { writeSessionHint } from '@/lib/session-hint';
import { leaveMessage, takeMessage } from '@/shared/lib/next-page-message';
import { loginHref } from '@/shared/lib/return-to';
import { useFreshPage } from './auth/use-fresh-page';
import { SessionHint } from './session-hint';
import { StudentFlag } from './student-flag';

/** Client-side providers: API client + session + TanStack Query, and toasts. */
export function Providers({ children }: { children: ReactNode }) {
  const t = useTranslations('errors');
  const tc = useTranslations('common');
  const openPage = useFreshPage();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  // A signed-in student's session could not be refreshed (expired, revoked,
  // or logged out elsewhere): explain, then log in again and come back here.
  const onSessionLost = useCallback(() => {
    leaveMessage({ kind: 'error', text: t('sessionExpired') });
    writeSessionHint(false);
    openPage(loginHref(`${pathnameRef.current}${window.location.search}`));
  }, [openPage, t]);

  useEffect(() => {
    const message = takeMessage();
    if (message) toast[message.kind](message.text);
  }, []);

  return (
    <ApiProvider apiUrl={env.NEXT_PUBLIC_API_URL} app="student" onSessionLost={onSessionLost}>
      <SessionHint />
      <StudentFlag />
      {children}
      <Toaster closeLabel={tc('close')} />
    </ApiProvider>
  );
}
