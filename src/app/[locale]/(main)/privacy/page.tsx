import type { Metadata } from 'next';
import { brand } from '@/config/brand';
import { getTranslations } from 'next-intl/server';
import { PlaceholderPage } from '@/components/common/placeholder-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('pages.privacy');
  return { title: t('title', { app: brand.name }) };
}

export default function Page() {
  return <PlaceholderPage page="privacy" />;
}
