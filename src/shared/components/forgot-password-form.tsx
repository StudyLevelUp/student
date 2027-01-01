'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuthApi } from '@/api/auth';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Input } from '@/ui/components/form-controls';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormAlert, FormField } from './form-field';
import { isIdentifier, normalizeMobile } from '../lib/contact';
import { useErrorMessage } from '../lib/use-error-message';
import { AuthShell } from './auth-shell';
import { SubmitButton } from './submit-button';

/**
 * S-AUTH-04, step 1. Email: a reset link is sent. Mobile: an SMS code is
 * sent and the student continues on the reset page to enter it. The API
 * answers the same either way, so this never reveals whether an account exists.
 */
export function ForgotPasswordForm() {
  const t = useTranslations('auth');
  const authApi = useAuthApi();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const schema = z.object({
    identifier: z.string().trim().refine(isIdentifier, t('validation.identifier')),
  });
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ identifier }) => {
    setFormError(null);
    const mobile = normalizeMobile(identifier);
    try {
      await authApi.forgotPassword({ identifier: mobile ?? identifier });
      if (mobile) {
        router.push(`/reset-password?identifier=${encodeURIComponent(mobile)}`);
      } else {
        setSentTo(identifier);
      }
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  const backToLogin = (
    <Link
      href="/login"
      className="font-medium text-text underline underline-offset-4 hover:no-underline"
    >
      {t('forgot.backToLogin')}
    </Link>
  );

  if (sentTo) {
    return (
      <AuthShell
        title={t('forgot.emailSentTitle')}
        subtitle={<span role="status">{t('forgot.emailSentText', { email: sentTo })}</span>}
      >
        <Button asChild variant="outline" size="lg" fullWidth>
          <Link href="/login">{t('forgot.backToLogin')}</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t('forgot.title')} subtitle={t('forgot.subtitle')} footer={backToLogin}>
      <form
        method="post"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        className="flex flex-col gap-4"
      >
        <FormAlert message={formError} />
        <FormField id="identifier" label={t('login.identifier')} error={errors.identifier?.message}>
          {(field) => (
            <Input
              {...field}
              {...form.register('identifier')}
              autoComplete="username"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </FormField>
        <SubmitButton variant="highlight" size="lg" fullWidth loading={isSubmitting}>
          {t('forgot.submit')}
        </SubmitButton>
      </form>
    </AuthShell>
  );
}
