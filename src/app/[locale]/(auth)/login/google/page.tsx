import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { GoogleReturn } from '@/components/auth/google-return';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.login');
  return { title: t('metaTitle'), robots: { index: false } };
}

export default function GoogleReturnPage() {
  return <GoogleReturn />;
}
