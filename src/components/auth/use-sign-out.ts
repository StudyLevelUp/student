'use client';

import { useAuth } from '@/api/auth';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { writeSessionHint } from '@/lib/session-hint';
import { leaveMessage } from '@/shared/lib/next-page-message';
import { markSignedOutOnPurpose } from '@/shared/lib/signed-out-on-purpose';
import { useFreshPage } from './use-fresh-page';

/** Log out of this device, then go home (§8.1). */
export function useSignOut(): () => Promise<void> {
  const { signOut } = useAuth();
  const openPage = useFreshPage();
  const t = useTranslations('auth');
  return useCallback(async () => {
    markSignedOutOnPurpose();
    writeSessionHint(false);
    await signOut();
    leaveMessage({ kind: 'success', text: t('loggedOut') });
    openPage('/');
  }, [openPage, signOut, t]);
}
