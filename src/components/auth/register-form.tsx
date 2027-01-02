'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuthApi } from '@/api/auth';
import { ApiError } from '@/api/core';
import { Link } from '@/i18n/navigation';
import { Input, Select } from '@/ui/components/form-controls';
import { PasswordInput } from '@/ui/components/password-input';
import { cn } from '@/ui/lib/utils';
import { ChevronDown } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useDeferredValue, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { isEmail, meetsPasswordRule } from '@/shared/lib/contact';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { AuthShell } from '@/shared/components/auth-shell';
import { PasswordChecklist } from '@/shared/components/password-checklist';
import { rememberSignup, usePendingSignup } from '@/lib/pending-signup';
import { GoogleSignIn } from './google-sign-in';
import { useRedirectIfSignedIn } from './use-redirect-if-signed-in';
import { VerifyEmailForm } from './verify-email-form';
import { useDistricts, useSchools } from '@/api/catalog';
import { SubmitButton } from '@/shared/components/submit-button';

/** A/L years a student can register for: this year and the next three. */
function alYears(): number[] {
  const now = new Date().getFullYear();
  return [now, now + 1, now + 2, now + 3];
}

/** Create a student account (S-AUTH-01, 06): with Google, or by email and a code. */
export function RegisterForm({ returnTo }: { returnTo: string }) {
  const leaving = useRedirectIfSignedIn(returnTo);
  const pending = usePendingSignup();
  const [notice, setNotice] = useState<string | null>(null);
  return pending ? (
    <VerifyEmailForm signup={pending} leaving={leaving} onExpired={setNotice} />
  ) : (
    <DetailsForm returnTo={returnTo} leaving={leaving} notice={notice} />
  );
}

/** Step 1. Optional details are folded away. */
function DetailsForm({
  returnTo,
  leaving,
  notice,
}: {
  returnTo: string;
  leaving: boolean;
  /** Why the student is back at the first step. */
  notice: string | null;
}) {
  const t = useTranslations('auth');
  const tc = useTranslations('common');
  const locale = useLocale();
  const authApi = useAuthApi();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(notice);
  const [showOptional, setShowOptional] = useState(false);

  const schema = z.object({
    fullName: z.string().trim().min(2, t('validation.name')).max(120, t('validation.name')),
    email: z.string().trim().refine(isEmail, t('validation.email')),
    password: z.string().refine(meetsPasswordRule, t('validation.password')),
    districtId: z.string(),
    schoolName: z.string().trim().max(200),
    alYear: z.string(),
  });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      districtId: '',
      schoolName: '',
      alYear: '',
    },
  });
  const { errors, isSubmitting } = form.formState;
  const password = useWatch({ control: form.control, name: 'password' });
  const districtId = Number(useWatch({ control: form.control, name: 'districtId' })) || null;
  const schoolQuery = useDeferredValue(
    useWatch({ control: form.control, name: 'schoolName' }).trim(),
  );

  const districts = useDistricts(showOptional);
  const schools = useSchools(districtId, schoolQuery);

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const district = Number(values.districtId) || undefined;
    try {
      const started = await authApi.register({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        ...(district ? { districtId: district } : {}),
        ...(district && values.schoolName ? { schoolName: values.schoolName } : {}),
        ...(values.alYear ? { alYear: Number(values.alYear) } : {}),
        preferredLanguage: locale === 'en' ? 'EN' : 'SI',
      });
      rememberSignup(started);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'ACCOUNT_ALREADY_EXISTS') {
        form.setError('email', { message: errorMessage(error) });
        form.setFocus('email');
        return;
      }
      if (error instanceof ApiError && error.code === 'AUTH_WEAK_PASSWORD') {
        form.setError('password', { message: errorMessage(error) });
        form.setFocus('password');
        return;
      }
      setFormError(errorMessage(error));
    }
  });

  const loginHref = returnTo === '/' ? '/login' : `/login?returnTo=${encodeURIComponent(returnTo)}`;

  return (
    <AuthShell
      title={t('register.title')}
      subtitle={t('register.subtitle')}
      footer={
        <>
          {t('register.haveAccount')}{' '}
          <Link
            href={loginHref}
            className="font-medium underline underline-offset-4 hover:no-underline"
          >
            {t('register.logIn')}
          </Link>
        </>
      }
    >
      <GoogleSignIn returnTo={returnTo} />
      <form
        method="post"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        className="flex flex-col gap-4"
      >
        <FormAlert message={formError} />
        <FormField id="fullName" label={t('register.fullName')} error={errors.fullName?.message}>
          {(field) => <Input {...field} {...form.register('fullName')} autoComplete="name" />}
        </FormField>

        <FormField id="email" label={t('register.email')} error={errors.email?.message}>
          {(field) => (
            <Input
              {...field}
              {...form.register('email')}
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </FormField>

        <FormField id="password" label={t('register.password')} error={errors.password?.message}>
          {(field) => (
            <PasswordInput
              {...field}
              {...form.register('password')}
              autoComplete="new-password"
              showLabel={tc('showPassword')}
              hideLabel={tc('hidePassword')}
            />
          )}
        </FormField>
        <div className="-mt-2">
          <PasswordChecklist
            value={password}
            labels={{
              length: t('passwordRules.length'),
              letter: t('passwordRules.letter'),
              number: t('passwordRules.number'),
            }}
          />
        </div>

        <div className="rounded-control border border-border-strong bg-surface">
          <button
            type="button"
            aria-expanded={showOptional}
            aria-controls="optional-details"
            onClick={() => {
              setShowOptional((value) => !value);
            }}
            className="flex min-h-12 w-full items-center justify-between gap-2 px-3.5 text-left text-ui font-medium"
          >
            {t('register.optionalTitle')}
            <ChevronDown
              aria-hidden="true"
              className={cn(
                'size-5 text-text-muted transition-transform',
                showOptional && 'rotate-180',
              )}
            />
          </button>
          {showOptional ? (
            <div id="optional-details" className="flex flex-col gap-4 border-t border-border p-4">
              <p className="text-sm text-text-muted">{t('register.optionalHint')}</p>
              <FormField id="districtId" label={t('register.district')}>
                {(field) => (
                  <Select {...field} {...form.register('districtId')}>
                    <option value="">{t('register.districtPlaceholder')}</option>
                    {districts.data?.map((district) => (
                      <option key={district.id} value={String(district.id)}>
                        {locale === 'en' ? district.nameEn : district.nameSi}
                      </option>
                    ))}
                  </Select>
                )}
              </FormField>
              <FormField
                id="schoolName"
                label={t('register.school')}
                hint={districtId ? undefined : t('register.schoolHint')}
                error={errors.schoolName?.message}
              >
                {(field) => (
                  <>
                    <Input
                      {...field}
                      {...form.register('schoolName')}
                      list="school-suggestions"
                      disabled={!districtId}
                      autoComplete="off"
                    />
                    <datalist id="school-suggestions">
                      {schools.data?.map((school) => (
                        <option key={school.id} value={school.name} />
                      ))}
                    </datalist>
                  </>
                )}
              </FormField>
              <FormField id="alYear" label={t('register.alYear')}>
                {(field) => (
                  <Select {...field} {...form.register('alYear')}>
                    <option value="">{t('register.alYearPlaceholder')}</option>
                    {alYears().map((year) => (
                      <option key={year} value={String(year)}>
                        {year}
                      </option>
                    ))}
                  </Select>
                )}
              </FormField>
            </div>
          ) : null}
        </div>

        <SubmitButton variant="highlight" size="lg" fullWidth loading={isSubmitting || leaving}>
          {t('register.submit')}
        </SubmitButton>
        <p className="text-sm text-text-muted">
          {t.rich('register.privacyNote', {
            terms: (chunks) => (
              <Link href="/terms" className="text-text underline underline-offset-4">
                {chunks}
              </Link>
            ),
            privacy: (chunks) => (
              <Link href="/privacy" className="text-text underline underline-offset-4">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </form>
    </AuthShell>
  );
}
