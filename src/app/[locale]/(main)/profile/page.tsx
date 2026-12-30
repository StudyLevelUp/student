import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { PageFrame } from '@/components/common/page';
import { RequireAuth } from '@/shared/components/require-auth';
import { ProfileSettings } from '@/components/profile/profile-settings';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('account');
  return { title: t('metaTitle'), robots: { index: false } };
}

/** Profile and settings (S-PRO-01..04, S-AUTH-07, 08). Personal data, so it loads in the browser. */
export default function ProfilePage() {
  return (
    <PageFrame className="max-w-[64rem]">
      <RequireAuth>
        <ProfileSettings />
      </RequireAuth>
    </PageFrame>
  );
}
