'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/api/auth';
import type { StudentProfileDto } from '@/api/profile';
import { Button } from '@/ui/components/button';
import { Input, Select } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, Trash2 } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useDeferredValue, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { LanguageSwitcher } from '@/components/language-switcher';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { formatMobile } from '@/shared/lib/contact';
import { queryKeys } from '@/api/query-keys';
import { markFeedbackSent } from '@/components/feedback/feedback-prompt';
import { FeedbackDialog } from '@/shared/components/feedback-dialog';
import { SecuritySection } from '@/shared/components/security-section';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useSignOut } from '@/components/auth/use-sign-out';
import { useDistricts, useSchools } from '@/api/catalog';
import { useProfileApi, useStudentProfile } from '@/api/profile';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const MEDIUMS = ['SINHALA', 'ENGLISH', 'TAMIL'] as const;
const STREAMS = [
  'PHYSICAL_SCIENCE',
  'BIOLOGICAL_SCIENCE',
  'COMMERCE',
  'ARTS',
  'TECHNOLOGY',
] as const;

/** A/L years to choose from: last year to three years ahead, plus a saved older year. */
function alYears(saved: number | null): number[] {
  const now = new Date().getFullYear();
  const years = [now - 1, now, now + 1, now + 2, now + 3];
  return saved && !years.includes(saved) ? [saved, ...years] : years;
}

const sectionClass =
  'flex flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-soft';

/** S-PRO-03: upload, change or remove the profile photo. */
function PhotoCard({ profile }: { profile: StudentProfileDto }) {
  const t = useTranslations('account');
  const format = useFormatter();
  const profileApi = useProfileApi();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const input = useRef<HTMLInputElement>(null);
  const key = queryKeys.profile(profile.id);

  const upload = useMutation({
    mutationFn: (file: File) => profileApi.uploadPhoto(file),
    onSuccess: (next) => {
      queryClient.setQueryData(key, next);
      toast.success(t('photoSaved'));
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });
  const remove = useMutation({
    mutationFn: () => profileApi.removePhoto(),
    onSuccess: (next) => {
      queryClient.setQueryData(key, next);
      toast.success(t('photoRemoved'));
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });

  const busy = upload.isPending || remove.isPending;
  return (
    <section aria-labelledby="photo-title" className={sectionClass}>
      <h2 id="photo-title" className="sr-only">
        {t('photoTitle')}
      </h2>
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <TutorAvatar name={profile.fullName} photoUrl={profile.photoUrl} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-xl font-semibold">{profile.fullName}</p>
          <p className="text-sm text-text-muted">
            {t('memberSince', {
              date: format.dateTime(new Date(user?.createdAt ?? profile.createdAt), {
                year: 'numeric',
                month: 'long',
              }),
            })}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Button
              variant="outline"
              size="sm"
              loading={upload.isPending}
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              <Camera aria-hidden="true" className="size-4" />
              {profile.photoUrl ? t('photoChange') : t('photoAdd')}
            </Button>
            {profile.photoUrl ? (
              <Button
                variant="ghost"
                size="sm"
                loading={remove.isPending}
                disabled={busy}
                onClick={() => {
                  remove.mutate();
                }}
              >
                <Trash2 aria-hidden="true" className="size-4" />
                {t('photoRemove')}
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-text-muted">{t('photoHint')}</p>
          <input
            ref={input}
            type="file"
            accept={PHOTO_TYPES.join(',')}
            className="sr-only"
            tabIndex={-1}
            aria-label={t('photoAdd')}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file) return;
              if (!PHOTO_TYPES.includes(file.type)) toast.error(t('photoWrongType'));
              else if (file.size > PHOTO_MAX_BYTES) toast.error(t('photoTooLarge'));
              else upload.mutate(file);
            }}
          />
        </div>
      </div>
    </section>
  );
}

/** S-PRO-01, S-PRO-02: name, school, district, A/L year, medium and stream. */
function DetailsForm({ profile }: { profile: StudentProfileDto }) {
  const t = useTranslations('account');
  const ta = useTranslations('auth');
  const tm = useTranslations('medium');
  const ts = useTranslations('stream');
  const locale = useLocale();
  const profileApi = useProfileApi();
  const { updateUser, user } = useAuth();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z.object({
    fullName: z.string().trim().min(2, ta('validation.name')).max(120, ta('validation.name')),
    districtId: z.string(),
    schoolName: z.string().trim().max(200),
    alYear: z.string(),
    medium: z.enum(MEDIUMS),
    stream: z.enum(STREAMS),
  });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: profile.fullName,
      districtId: profile.district ? String(profile.district.id) : '',
      schoolName: profile.school?.name ?? '',
      alYear: profile.alYear ? String(profile.alYear) : '',
      medium: profile.medium,
      stream: profile.stream,
    },
  });
  const { errors, isSubmitting, isDirty } = form.formState;
  const districtId = Number(useWatch({ control: form.control, name: 'districtId' })) || null;
  const schoolQuery = useDeferredValue(
    useWatch({ control: form.control, name: 'schoolName' }).trim(),
  );

  const districts = useDistricts();
  const schools = useSchools(districtId, schoolQuery);

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const district = Number(values.districtId) || null;
    try {
      const next = await profileApi.update({
        fullName: values.fullName,
        districtId: district,
        // A school needs a district.
        schoolName: district && values.schoolName ? values.schoolName : null,
        alYear: Number(values.alYear) || null,
        medium: values.medium,
        stream: values.stream,
      });
      queryClient.setQueryData(queryKeys.profile(next.id), next);
      if (user) updateUser({ ...user, fullName: next.fullName });
      form.reset({ ...values, schoolName: next.school?.name ?? '' });
      toast.success(t('saved'));
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <section aria-labelledby="details-title" className={sectionClass}>
      <div>
        <h2 id="details-title" className="text-lg font-semibold">
          {t('detailsTitle')}
        </h2>
        <p className="text-sm text-text-muted">{t('detailsHint')}</p>
      </div>
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <FormField id="fullName" label={t('fullName')} error={errors.fullName?.message}>
          {(field) => <Input {...field} {...form.register('fullName')} autoComplete="name" />}
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="districtId" label={t('district')}>
            {(field) => (
              <Select {...field} {...form.register('districtId')}>
                <option value="">{t('districtPlaceholder')}</option>
                {/* The saved district shows before the list loads, so the select keeps its value. */}
                {(districts.data ?? (profile.district ? [profile.district] : [])).map(
                  (district) => (
                    <option key={district.id} value={district.id}>
                      {locale === 'en' ? district.nameEn : district.nameSi}
                    </option>
                  ),
                )}
              </Select>
            )}
          </FormField>
          <FormField
            id="schoolName"
            label={t('school')}
            hint={districtId ? undefined : t('schoolHint')}
            error={errors.schoolName?.message}
          >
            {(field) => (
              <>
                <Input
                  {...field}
                  {...form.register('schoolName')}
                  list="profile-school-suggestions"
                  disabled={!districtId}
                  autoComplete="off"
                />
                <datalist id="profile-school-suggestions">
                  {schools.data?.map((school) => (
                    <option key={school.id} value={school.name} />
                  ))}
                </datalist>
              </>
            )}
          </FormField>
          <FormField id="alYear" label={t('alYear')}>
            {(field) => (
              <Select {...field} {...form.register('alYear')}>
                <option value="">{t('alYearPlaceholder')}</option>
                {alYears(profile.alYear).map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField id="medium" label={t('medium')}>
            {(field) => (
              <Select {...field} {...form.register('medium')}>
                {MEDIUMS.map((medium) => (
                  <option key={medium} value={medium}>
                    {tm(medium)}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField id="stream" label={t('stream')} className="sm:col-span-2">
            {(field) => (
              <Select {...field} {...form.register('stream')}>
                {STREAMS.map((stream) => (
                  <option key={stream} value={stream}>
                    {ts(stream)}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        </div>
        <Button type="submit" className="self-start" loading={isSubmitting} disabled={!isDirty}>
          {t('save')}
        </Button>
      </form>
    </section>
  );
}

/** Profile and settings (S-PRO-01..04, S-AUTH-07, 08). */
export function ProfileSettings() {
  const t = useTranslations('account');
  const tc = useTranslations('common');
  const signOut = useSignOut();
  const profile = useStudentProfile();

  if (profile.isPending) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label={tc('loading')}>
        <Skeleton className="h-32 w-full rounded-card" />
        <Skeleton className="h-96 w-full rounded-card" />
      </div>
    );
  }
  if (profile.isError) {
    return (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void profile.refetch()}>{tc('retry')}</Button>}
      />
    );
  }

  const data = profile.data;
  const contact = [
    data.email ? { label: t('email'), value: data.email } : null,
    data.phone ? { label: t('mobile'), value: formatMobile(data.phone) } : null,
  ].filter((row) => row !== null);

  return (
    <div className="flex flex-col gap-6">
      <PhotoCard profile={data} />
      <DetailsForm key={data.id} profile={data} />
      <section aria-labelledby="language-title" className={sectionClass}>
        <h2 id="language-title" className="text-lg font-semibold">
          {t('language')}
        </h2>
        <LanguageSwitcher className="self-start" />
        <p className="text-sm text-text-muted">{t('languageHint')}</p>
      </section>
      {contact.length > 0 ? (
        <section aria-labelledby="contact-title" className={sectionClass}>
          <h2 id="contact-title" className="text-lg font-semibold">
            {t('contactTitle')}
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {contact.map((row) => (
              <div key={row.label}>
                <dt className="text-sm text-text-muted">{row.label}</dt>
                <dd className="break-all">{row.value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-text-muted">{t('contactHint')}</p>
        </section>
      ) : null}
      <section aria-labelledby="feedback-title" className={sectionClass}>
        <h2 id="feedback-title" className="text-lg font-semibold">
          {t('feedbackTitle')}
        </h2>
        <p className="text-text-muted">{t('feedbackText')}</p>
        <FeedbackDialog
          onSent={markFeedbackSent}
          trigger={(open) => (
            <Button variant="outline" className="self-start" onClick={open}>
              {t('feedbackButton')}
            </Button>
          )}
        />
      </section>
      <SecuritySection signOut={signOut} afterSignOutPath="/" canDeleteAccount />
    </div>
  );
}
