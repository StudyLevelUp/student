'use client';

import { useAuthApi } from '@/api/auth';
import { Link } from '@/i18n/navigation';
import { readGoogleAnswer, takeGoogleAttempt } from '@/lib/google-identity';
import { AuthShell } from '@/shared/components/auth-shell';
import { FormAlert } from '@/shared/components/form-field';
import { safeReturnTo } from '@/shared/lib/return-to';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { LoadingState } from '@/ui/components/spinner';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useFinishSignIn } from './use-finish-sign-in';
import { useRedirectIfSignedIn } from './use-redirect-if-signed-in';

/** Where Google sends the student back: finishes the login and opens the next page. */
export function GoogleReturn() {
  const t = useTranslations('auth.google');
  const te = useTranslations('errors');
  const locale = useLocale();
  const authApi = useAuthApi();
  const finishSignIn = useFinishSignIn();
  const errorMessage = useErrorMessage();
  const started = useRef(false);
  const [returnTo, setReturnTo] = useState('/');
  const [error, setError] = useState<string | null>(null);
  useRedirectIfSignedIn(returnTo);

  const finish = useEffectEvent(async () => {
    const attempt = takeGoogleAttempt();
    const answer = readGoogleAnswer(window.location.hash, attempt);
    // The token must not stay in the address bar or the history.
    window.history.replaceState(window.history.state, '', window.location.pathname);
    if (answer.kind === 'cancelled') {
      window.location.replace(safeReturnTo(attempt?.from, '/login'));
      return;
    }
    if (answer.kind === 'failed') {
      setError(te('codes.AUTH_GOOGLE_FAILED'));
      return;
    }
    setReturnTo(safeReturnTo(attempt?.returnTo));
    try {
      finishSignIn(
        await authApi.signInWithGoogle({
          credential: answer.credential,
          preferredLanguage: locale === 'en' ? 'EN' : 'SI',
          rememberMe: true,
        }),
      );
    } catch (failure) {
      setError(errorMessage(failure));
    }
  });

  useEffect(() => {
    // The answer can be read only once.
    if (started.current) return;
    started.current = true;
    void finish();
  }, []);

  if (error) {
    return (
      <AuthShell title={t('failedTitle')}>
        <FormAlert message={error} />
        <Button asChild variant="highlight" size="lg" fullWidth>
          <Link href="/login">{t('back')}</Link>
        </Button>
      </AuthShell>
    );
  }
  return <LoadingState label={t('finishing')} className="m-auto" />;
}
