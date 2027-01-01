'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuthApi } from '@/api/auth';
import { ApiError } from '@/api/core';
import { rememberSignup, savePendingSignup, type PendingSignup } from '@/lib/pending-signup';
import { AuthShell } from '@/shared/components/auth-shell';
import { CodeInput } from '@/shared/components/code-input';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { SubmitButton } from '@/shared/components/submit-button';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { toast } from '@/ui/components/toaster';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useFinishSignIn } from './use-finish-sign-in';

/** Seconds until `time`, counted down. */
function useSecondsUntil(time: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return Math.max(0, Math.ceil((time - now) / 1000));
}

/** Step 2 of the sign-up (S-AUTH-01): the 6-digit code from the email. */
export function VerifyEmailForm({
  signup,
  leaving,
  onExpired,
}: {
  signup: PendingSignup;
  leaving: boolean;
  /** The sign-up is gone; the details have to be typed again. */
  onExpired: (message: string) => void;
}) {
  const t = useTranslations('auth');
  const authApi = useAuthApi();
  const finishSignIn = useFinishSignIn();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const wait = useSecondsUntil(signup.resendAt);

  const schema = z.object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, t('validation.code')),
  });
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { code: '' },
  });
  const { errors, isSubmitting } = form.formState;
  const code = useWatch({ control: form.control, name: 'code' });

  /** True when the error was "this sign-up is gone". */
  const expired = (error: unknown): boolean => {
    if (!(error instanceof ApiError) || error.code !== 'AUTH_SIGNUP_EXPIRED') return false;
    savePendingSignup(null);
    onExpired(errorMessage(error));
    return true;
  };

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const auth = await authApi.verifySignup({
        signupToken: signup.signupToken,
        code: values.code,
        rememberMe: true,
      });
      // Forgotten only when this page closes, so the first step does not flash up.
      window.addEventListener(
        'pagehide',
        () => {
          savePendingSignup(null);
        },
        { once: true },
      );
      finishSignIn(auth);
    } catch (error) {
      if (expired(error)) return;
      if (error instanceof ApiError && error.code === 'AUTH_VERIFICATION_CODE_INVALID') {
        form.setValue('code', '');
        form.setError('code', { message: errorMessage(error) });
        form.setFocus('code');
        return;
      }
      setFormError(errorMessage(error));
    }
  });

  const resend = async () => {
    setFormError(null);
    setResending(true);
    try {
      rememberSignup(await authApi.resendSignupCode({ signupToken: signup.signupToken }));
      form.reset();
      toast.success(t('verify.resent'));
    } catch (error) {
      if (!expired(error)) setFormError(errorMessage(error));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      title={t('verify.title')}
      subtitle={
        <span role="status" className="break-words">
          {t('verify.subtitle', { email: signup.email })}
        </span>
      }
    >
      <form
        method="post"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        className="flex flex-col gap-4"
      >
        <FormAlert message={formError} />
        <FormField
          id="code"
          label={t('verify.code')}
          hint={t('verify.spam')}
          error={errors.code?.message}
        >
          {(field) => <CodeInput {...field} {...form.register('code')} value={code} autoFocus />}
        </FormField>
        <SubmitButton variant="highlight" size="lg" fullWidth loading={isSubmitting || leaving}>
          {t('verify.submit')}
        </SubmitButton>
        <div className="flex flex-wrap justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            loading={resending}
            disabled={wait > 0 || isSubmitting || leaving}
            onClick={() => void resend()}
          >
            {wait > 0 ? t('verify.resendIn', { seconds: wait }) : t('verify.resend')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={isSubmitting || leaving}
            onClick={() => {
              savePendingSignup(null);
            }}
          >
            {t('verify.changeEmail')}
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}
