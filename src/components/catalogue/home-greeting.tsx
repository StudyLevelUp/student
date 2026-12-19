'use client';

import { useAuth } from '@/api/auth';
import { brand } from '@/config/brand';
import { useTranslations } from 'next-intl';
import { firstName } from '@/shared/lib/user';

/** "Welcome back, Nimal" when signed in; the general welcome otherwise. */
export function HomeGreeting() {
  const t = useTranslations('home');
  const { user } = useAuth();
  const name = firstName(user);
  return (
    <h1 className="text-2xl font-bold md:text-[2rem] md:leading-tight">
      {name ? t('greetingNamed', { name }) : t('greeting', { app: brand.name })}
    </h1>
  );
}
