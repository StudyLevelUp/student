'use client';

import { useAuth, type AuthResponseDto } from '@/api/auth';
import { writeSessionHint } from '@/lib/session-hint';
import { leaveMessage } from '@/shared/lib/next-page-message';
import { firstName } from '@/shared/lib/user';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

/** Signs the student in on this page; useRedirectIfSignedIn then opens the next one. */
export function useFinishSignIn(): (auth: AuthResponseDto) => void {
  const t = useTranslations('auth');
  const { signIn } = useAuth();
  return useCallback(
    (auth) => {
      const name = firstName(auth.user);
      if (name) leaveMessage({ kind: 'success', text: t('welcome', { name }) });
      writeSessionHint(true);
      signIn(auth);
    },
    [signIn, t],
  );
}
