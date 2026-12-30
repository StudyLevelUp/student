import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { cn } from '@/ui/lib/utils';
import { getTranslations } from 'next-intl/server';
import { column } from './parts';

/** The black band that closes the front page. */
export async function ClosingBand() {
  const t = await getTranslations('landing.closing');
  return (
    <section className="bg-primary text-on-primary">
      <div className={cn(column, 'flex flex-col items-center gap-6 py-14 text-center md:py-18')}>
        <h2 className="text-[2rem] leading-tight font-semibold tracking-[-0.035em] text-on-primary md:text-[2.5rem]">
          {t('title')}
        </h2>
        <Button
          asChild
          size="lg"
          className="min-h-13 bg-surface px-7 text-text hover:bg-primary-soft active:bg-primary-soft md:min-h-13"
        >
          <Link href="/register">{t('register')}</Link>
        </Button>
      </div>
    </section>
  );
}
