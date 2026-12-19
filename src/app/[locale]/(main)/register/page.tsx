import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { RegisterForm } from '@/components/auth/register-form';
import { safeReturnTo } from '@/shared/lib/return-to';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.register');
  return { title: t('metaTitle') };
}

export default async function RegisterPage({ searchParams }: PageProps<'/[locale]/register'>) {
  const { returnTo } = await searchParams;
  return <RegisterForm returnTo={safeReturnTo(typeof returnTo === 'string' ? returnTo : null)} />;
}
