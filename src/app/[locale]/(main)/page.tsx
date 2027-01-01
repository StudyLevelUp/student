import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Landing } from '@/components/landing/landing';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('landing');
  return { title: { absolute: t('metaTitle') }, description: t('metaDescription') };
}

/**
 * The front page visitors see. It is a ready copy, made again at most once a
 * minute, so nothing here may read cookies or headers: that would build it
 * again for every visitor. Signed-in students get home/page.tsx at this same
 * address (see proxy.ts).
 */
export default function FrontPage() {
  return <Landing />;
}
