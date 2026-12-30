import { brand } from '@/config/brand';
import { useTranslations } from 'next-intl';
import { PageFrame, PageHeader } from './page';

/** About / Privacy / Terms until the final text is written (marked as a placeholder). */
export function PlaceholderPage({ page }: { page: 'about' | 'privacy' | 'terms' }) {
  const t = useTranslations('pages');
  return (
    <PageFrame className="md:gap-8">
      <PageHeader title={t(`${page}.title`, { app: brand.name })} />
      <div className="flex max-w-[68ch] flex-col gap-4">
        <p>{t(`${page}.text`, { app: brand.name })}</p>
        <p className="text-ui text-text-muted">{t('placeholder')}</p>
      </div>
    </PageFrame>
  );
}
