'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth, useAuthApi } from '@/api/auth';
import { ApiError } from '@/api/core';
import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { Checkbox, Input } from '@/ui/components/form-controls';
import { PasswordInput } from '@/ui/components/password-input';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { isIdentifier } from '@/shared/lib/contact';
import { firstName } from '@/shared/lib/user';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { AuthShell } from '@/shared/components/auth-shell';
import { writeSessionHint } from '@/lib/session-hint';
import { leaveMessage } from '@/shared/lib/next-page-message';
import { useRedirectIfSignedIn } from './use-redirect-if-signed-in';
import { SubmitButton } from '@/shared/components/submit-button';

/** Log in with email or mobile in one field (S-AUTH-02, 05, 06). */
export function LoginForm({ returnTo }: { returnTo: string }) {
  const t = useTranslations('auth');
  const tc = useTranslations('common');
  const authApi = useAuthApi();
  const { signIn } = useAuth();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);
  const leaving = useRedirectIfSignedIn(returnTo);

  const schema = z.object({
    identifier: z.string().trim().refine(isIdentifier, t('validation.identifier')),
    password: z.string().min(1, t('validation.required')),
    rememberMe: z.boolean(),
  });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '', password: '', rememberMe: true },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const auth = await authApi.login(values);
      const name = firstName(auth.user);
      if (name) leaveMessage({ kind: 'success', text: t('welcome', { name }) });
      writeSessionHint(true);
      signIn(auth);
    } catch (error) {
      setFormError(errorMessage(error));
      if (error instanceof ApiError && error.code === 'AUTH_INVALID_CREDENTIALS') {
        form.setValue('password', '');
        form.setFocus('password');
      }
    }
  });

  const registerHref =
    returnTo === '/' ? '/register' : `/register?returnTo=${encodeURIComponent(returnTo)}`;

  return (
    <AuthShell
      title={t('login.title')}
      subtitle={t('login.subtitle')}
      footer={
        <>
          {t('login.noAccount', { app: brand.name })}{' '}
          <Link
            href={registerHref}
            className="font-medium underline underline-offset-4 hover:no-underline"
          >
            {t('login.createAccount')}
          </Link>
        </>
      }
    >
      {returnTo.includes('enrol=1') ? (
        <p className="rounded-control bg-primary-soft px-4 py-3 text-ui">
          {t('login.enrolNotice')}
        </p>
      ) : null}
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
        <FormField id="password" label={t('login.password')} error={errors.password?.message}>
          {(field) => (
            <PasswordInput
              {...field}
              {...form.register('password')}
              autoComplete="current-password"
              showLabel={tc('showPassword')}
              hideLabel={tc('hidePassword')}
            />
          )}
        </FormField>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-ui">
            <Checkbox {...form.register('rememberMe')} />
            {t('login.rememberMe')}
          </label>
          <Link
            href="/forgot-password"
            className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 hover:no-underline"
          >
            {t('login.forgot')}
          </Link>
        </div>
        <SubmitButton variant="highlight" size="lg" fullWidth loading={isSubmitting || leaving}>
          {t('login.submit')}
        </SubmitButton>
      </form>
    </AuthShell>
  );
}
