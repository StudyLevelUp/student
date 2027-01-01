'use client';

import { useAuthApi } from '@/api/auth';
import { env } from '@/env';
import { showGoogleButton } from '@/lib/google-identity';
import { FormAlert } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useFinishSignIn } from './use-finish-sign-in';

/**
 * "Continue with Google" and the line under it: logs in, or makes the account
 * the first time. Shows nothing when Google is not set up or cannot be reached.
 */
export function GoogleSignIn() {
  const t = useTranslations('auth.google');
  const locale = useLocale();
  const authApi = useAuthApi();
  const finishSignIn = useFinishSignIn();
  const errorMessage = useErrorMessage();
  const box = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clientId = env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  const signInWith = useEffectEvent(async (credential: string) => {
    setError(null);
    setBusy(true);
    try {
      finishSignIn(
        await authApi.signInWithGoogle({
          credential,
          preferredLanguage: locale === 'en' ? 'EN' : 'SI',
          rememberMe: true,
        }),
      );
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  });

  useEffect(() => {
    if (!clientId || !box.current) return;
    return showGoogleButton(box.current, {
      clientId,
      locale,
      onCredential: (credential) => void signInWith(credential),
      onUnavailable: () => {
        setAvailable(false);
      },
    });
  }, [clientId, locale]);

  if (!clientId || !available) return null;
  return (
    <div className="flex flex-col gap-5">
      <FormAlert message={error} />
      <div
        ref={box}
        aria-busy={busy}
        className="flex min-h-11 w-full justify-center overflow-hidden aria-busy:pointer-events-none aria-busy:opacity-50"
      />
      <p className="flex items-center gap-3 text-sm text-text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        {t('or')}
      </p>
    </div>
  );
}
