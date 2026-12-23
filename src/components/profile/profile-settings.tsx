'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/api/auth';
import type { StudentProfileDto } from '@/api/profile';
import { Button } from '@/ui/components/button';
import { Input, Select } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { Spinner } from '@/ui/components/spinner';
import { cn } from '@/ui/lib/utils';
import { Link } from '@/i18n/navigation';
import { routes } from '@/lib/routes';
import { ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Camera,
  Globe,
  Heart,
  KeyRound,
  Mail,
  PlayCircle,
  ReceiptText,
  Trash2,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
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
  'flex scroll-mt-24 flex-col gap-4 rounded-card border border-border bg-surface p-5 md:px-6';
const groupClass = 'text-xs font-semibold tracking-[0.06em] text-text-muted uppercase';

interface NavSection {
  id: string;
  label: string;
  icon: LucideIcon;
  danger?: boolean;
}

/** Jump links to each card: a side list on laptops, a row of chips on phones. */
function ProfileNav({ sections }: { sections: NavSection[] }) {
  const t = useTranslations('account');
  const [active, setActive] = useState(sections[0]?.id ?? '');

  useEffect(() => {
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) seen.set(entry.target.id, entry.isIntersecting);
        const first = sections.find((section) => seen.get(section.id));
        if (first) setActive(first.id);
      },
      { rootMargin: '-96px 0px -55% 0px' },
    );
    for (const section of sections) {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    }
    return () => {
      observer.disconnect();
    };
  }, [sections]);

  return (
    <nav
      aria-label={t('sectionsLabel')}
      className="-mx-4 overflow-x-auto px-4 lg:sticky lg:top-24 lg:mx-0 lg:self-start lg:overflow-visible lg:px-0"
    >
      <ul className="flex gap-2 lg:flex-col lg:gap-0.5">
        {sections.map((section) => {
          const on = active === section.id;
          return (
            <li key={section.id} className="shrink-0">
              <a
                href={`#${section.id}`}
                aria-current={on ? 'true' : undefined}
                onClick={() => {
                  setActive(section.id);
                }}
                className={cn(
                  'flex min-h-10 items-center gap-2.5 rounded-full border px-3.5 text-[0.9375rem] font-medium whitespace-nowrap transition-colors lg:rounded-control lg:border-0 lg:px-3',
                  on
                    ? 'border-text bg-text text-surface lg:bg-primary-soft lg:text-primary-hover'
                    : section.danger
                      ? 'border-border bg-surface text-danger lg:bg-transparent lg:hover:bg-danger-soft'
                      : 'border-border bg-surface text-text-muted hover:text-text lg:bg-transparent lg:hover:bg-surface-muted',
                )}
              >
                <section.icon aria-hidden="true" className="hidden size-[1.0625rem] lg:block" />
                {section.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The band at the top: photo (S-PRO-03: add, change, remove), name, studies, school, links. */
function ProfileHeader({ profile }: { profile: StudentProfileDto }) {
  const t = useTranslations('account');
  const th = useTranslations('home');
  const tm = useTranslations('medium');
  const ts = useTranslations('stream');
  const tn = useTranslations('nav');
  const to = useTranslations('orders');
  const locale = useLocale();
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
  const details = [
    profile.alYear ? th('examYear', { year: profile.alYear }) : null,
    th('streamLine', { stream: ts(profile.stream) }),
    tm(profile.medium),
  ].filter(Boolean);
  const place = [
    profile.school?.name,
    profile.district ? (locale === 'en' ? profile.district.nameEn : profile.district.nameSi) : null,
  ].filter(Boolean);

  return (
    <section aria-labelledby="photo-title" className="border-b border-border bg-surface">
      <h2 id="photo-title" className="sr-only">
        {t('photoTitle')}
      </h2>
      <div className="mx-auto flex max-w-[1080px] flex-col items-center gap-5 px-4 py-7 text-center md:flex-row md:gap-6 md:px-6 md:py-9 md:text-left">
        <div className="relative shrink-0">
          <TutorAvatar name={profile.fullName} photoUrl={profile.photoUrl} size="lg" />
          <button
            type="button"
            aria-label={t('photoChangeLabel')}
            disabled={busy}
            onClick={() => input.current?.click()}
            className="absolute -right-1 -bottom-1 flex size-9 items-center justify-center rounded-full border border-border-strong bg-surface text-text shadow-raised transition-colors hover:bg-background disabled:opacity-60"
          >
            {upload.isPending ? (
              <Spinner className="size-4" />
            ) : (
              <Camera aria-hidden="true" className="size-4" />
            )}
          </button>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-[1.625rem] leading-tight font-semibold tracking-[-0.03em] md:text-[2rem]">
            {profile.fullName}
          </p>
          <p className="text-text-muted md:text-[0.9375rem]">{details.join(' · ')}</p>
          <p className="text-sm text-text-muted">
            {[
              ...place,
              t('memberSince', {
                date: format.dateTime(new Date(user?.createdAt ?? profile.createdAt), {
                  year: 'numeric',
                  month: 'long',
                }),
              }),
            ].join(' · ')}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm md:justify-start">
            <button
              type="button"
              disabled={busy}
              onClick={() => input.current?.click()}
              className="inline-flex min-h-9 items-center font-semibold text-primary hover:underline disabled:opacity-60"
            >
              {profile.photoUrl ? t('photoChange') : t('photoAdd')}
            </button>
            {profile.photoUrl ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  remove.mutate();
                }}
                className="inline-flex min-h-9 items-center gap-1.5 text-text-muted hover:text-danger disabled:opacity-60"
              >
                {remove.isPending ? <Spinner className="size-3.5" /> : null}
                {t('photoRemove')}
              </button>
            ) : null}
            <span className="text-text-muted">{t('photoHint')}</span>
          </div>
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
        <div className="grid w-full grid-cols-2 gap-2 md:flex md:w-auto">
          <Button asChild variant="outline">
            <Link href={routes.myCourses}>
              <PlayCircle aria-hidden="true" className="size-4" />
              {tn('myCourses')}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={routes.orders}>
              <ReceiptText aria-hidden="true" className="size-4" />
              {to('title')}
            </Link>
          </Button>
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
    <section
      id="details"
      aria-labelledby="details-title"
      className="scroll-mt-24 overflow-hidden rounded-card border border-border bg-surface"
    >
      <div className="px-5 pt-5 md:px-6">
        <h2 id="details-title" className="text-[1.0625rem] font-semibold">
          {t('detailsTitle')}
        </h2>
        <p className="text-sm text-text-muted">{t('detailsHint')}</p>
      </div>
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col">
        <div className="flex flex-col gap-4 px-5 pt-5 pb-6 md:px-6">
          <FormAlert message={formError} />
          <p className={groupClass}>{t('aboutYou')}</p>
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
          </div>
          <p className={cn(groupClass, 'mt-2')}>{t('yourStudies')}</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
            <FormField id="stream" label={t('stream')} className="sm:col-span-2 lg:col-span-1">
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
        </div>
        <div className="flex flex-col gap-3 border-t border-border bg-background px-5 py-3.5 sm:flex-row sm:items-center md:px-6">
          <p aria-live="polite" className="flex flex-1 items-center gap-2 text-sm text-text-muted">
            {isDirty ? (
              <>
                <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
                {t('unsaved')}
              </>
            ) : null}
          </p>
          <div className="flex gap-2">
            {isDirty ? (
              <Button
                type="button"
                variant="ghost"
                disabled={isSubmitting}
                onClick={() => {
                  setFormError(null);
                  form.reset();
                }}
              >
                {t('discard')}
              </Button>
            ) : null}
            <Button
              type="submit"
              className="flex-1 sm:flex-none"
              loading={isSubmitting}
              disabled={!isDirty}
            >
              {t('save')}
            </Button>
          </div>
        </div>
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
      <div
        className="mx-auto flex max-w-[1080px] flex-col gap-4 px-4 py-6 md:px-6"
        role="status"
        aria-label={tc('loading')}
      >
        <Skeleton className="h-32 w-full rounded-card" />
        <Skeleton className="h-96 w-full rounded-card" />
      </div>
    );
  }
  if (profile.isError) {
    return (
      <div className="mx-auto max-w-[1080px] px-4 py-6 md:px-6">
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void profile.refetch()}>{tc('retry')}</Button>}
        />
      </div>
    );
  }

  const data = profile.data;
  const contact = [
    data.email ? { label: t('email'), value: data.email } : null,
    data.phone ? { label: t('mobile'), value: formatMobile(data.phone) } : null,
  ].filter((row) => row !== null);
  const sections = [
    { id: 'details', label: t('navDetails'), icon: UserRound },
    ...(contact.length > 0 ? [{ id: 'contact', label: t('navContact'), icon: Mail }] : []),
    { id: 'language', label: t('navLanguage'), icon: Globe },
    { id: 'security', label: t('navSecurity'), icon: KeyRound },
    { id: 'feedback', label: t('navFeedback'), icon: Heart },
    { id: 'delete', label: t('navDelete'), icon: Trash2, danger: true },
  ];

  return (
    <>
      <ProfileHeader profile={data} />
      <div className="mx-auto grid max-w-[1080px] gap-4 px-4 py-5 md:px-6 md:py-8 lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:gap-8">
        <ProfileNav sections={sections} />
        <div className="flex min-w-0 flex-col gap-4">
          <DetailsForm key={data.id} profile={data} />
          {contact.length > 0 ? (
            <section id="contact" aria-labelledby="contact-title" className={sectionClass}>
              <h2 id="contact-title" className="text-[1.0625rem] font-semibold">
                {t('contactTitle')}
              </h2>
              <dl className="grid gap-3 sm:grid-cols-2">
                {contact.map((row) => (
                  <div
                    key={row.label}
                    className="rounded-control border border-border px-3.5 py-2.5"
                  >
                    <dt className="text-[0.8125rem] text-text-muted">{row.label}</dt>
                    <dd className="font-medium break-all">{row.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-sm text-text-muted">{t('contactHint')}</p>
            </section>
          ) : null}
          <section id="language" aria-labelledby="language-title" className={sectionClass}>
            <h2 id="language-title" className="text-[1.0625rem] font-semibold">
              {t('language')}
            </h2>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <LanguageSwitcher className="self-start" />
              <p className="text-sm text-text-muted">{t('languageHint')}</p>
            </div>
          </section>
          <SecuritySection signOut={signOut} afterSignOutPath="/" canDeleteAccount>
            <section
              id="feedback"
              aria-labelledby="feedback-title"
              className={cn(sectionClass, 'sm:flex-row sm:items-center sm:justify-between')}
            >
              <div className="flex flex-col gap-1">
                <h2 id="feedback-title" className="text-[1.0625rem] font-semibold">
                  {t('feedbackTitle')}
                </h2>
                <p className="text-sm text-text-muted">{t('feedbackText')}</p>
              </div>
              <FeedbackDialog
                onSent={markFeedbackSent}
                trigger={(open) => (
                  <Button variant="outline" className="self-start sm:self-center" onClick={open}>
                    {t('feedbackButton')}
                  </Button>
                )}
              />
            </section>
          </SecuritySection>
        </div>
      </div>
    </>
  );
}
