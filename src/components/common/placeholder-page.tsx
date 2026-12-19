import { brand } from '@/config/brand';
import { Info } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** About / Privacy / Terms until the final text is written (marked as a placeholder). */
export function PlaceholderPage({ page }: { page: 'about' | 'privacy' | 'terms' }) {
  const t = useTranslations('pages');
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-8 md:py-12">
      <h1 className="text-2xl font-bold md:text-3xl">{t(`${page}.title`, { app: brand.name })}</h1>
      <p className="flex items-start gap-2 rounded-control bg-warning-soft px-4 py-3 text-warning">
        <Info aria-hidden="true" className="mt-1 size-4 shrink-0" />
        {t('placeholder')}
      </p>
      <p className="text-lg">{t(`${page}.text`, { app: brand.name })}</p>
    </article>
  );
}
