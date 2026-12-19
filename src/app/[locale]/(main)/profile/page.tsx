import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { RequireAuth } from '@/shared/components/require-auth';
import { ProfileSettings } from '@/components/profile/profile-settings';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('account');
  return { title: t('metaTitle'), robots: { index: false } };
}

/** Profile and settings (S-PRO-01..04, S-AUTH-07, 08). Personal data, so it loads in the browser. */
export default async function ProfilePage() {
  const t = await getTranslations('account');
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6 md:py-8">
      <h1 className="text-2xl font-bold md:text-3xl">{t('title')}</h1>
      <RequireAuth>
        <ProfileSettings />
      </RequireAuth>
    </div>
  );
}
