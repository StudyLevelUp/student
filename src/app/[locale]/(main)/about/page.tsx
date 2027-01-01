import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { TextPage } from '@/components/common/text-page';
import { Link } from '@/i18n/navigation';
import { routes } from '@/lib/routes';
import { Button } from '@/ui/components/button';
import { brand } from '@/config/brand';

const SECTIONS = ['learn', 'teachers', 'language', 'price', 'contact'] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('pages.about');
  return { title: t('title', { app: brand.name }), description: t('lead', { app: brand.name }) };
}

export default async function AboutPage() {
  const t = await getTranslations('pages.about');
  const names = { app: brand.name, email: brand.supportEmail };
  return (
    <TextPage
      title={t('title', names)}
      lead={t('lead', names)}
      sections={SECTIONS.map((id) => ({
        id,
        title: t(`sections.${id}.title`),
        text: t(`sections.${id}.text`, names),
      }))}
    >
      <Button asChild variant="highlight" className="self-start">
        <Link href={routes.courses}>{t('browse')}</Link>
      </Button>
    </TextPage>
  );
}
