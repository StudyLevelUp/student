import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { TextPage } from '@/components/common/text-page';
import { brand } from '@/config/brand';

const SECTIONS = [
  'collect',
  'use',
  'see',
  'cookies',
  'keep',
  'choices',
  'young',
  'contact',
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('pages.privacy');
  return { title: t('title', { app: brand.name }), description: t('lead', { app: brand.name }) };
}

export default async function PrivacyPage() {
  const t = await getTranslations('pages.privacy');
  const names = { app: brand.name, email: brand.supportEmail };
  return (
    <TextPage
      title={t('title', names)}
      lead={t('lead', names)}
      updated={(await getTranslations('pages'))('updated')}
      sections={SECTIONS.map((id) => ({
        id,
        title: t(`sections.${id}.title`),
        text: t(`sections.${id}.text`, names),
      }))}
    />
  );
}
