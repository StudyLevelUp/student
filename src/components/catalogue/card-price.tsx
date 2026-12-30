import { getPricing } from '@/lib/server-api';
import { getFormatter, getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

async function Price({ courseId }: { courseId: string }) {
  const pricing = await getPricing(courseId);
  // Unknown: say nothing here; the course page asks again.
  if (!pricing) return null;
  const t = await getTranslations();
  const format = await getFormatter();
  const money = (amount: number) =>
    format.number(amount, {
      style: 'currency',
      currency: pricing.currency,
      maximumFractionDigits: 0,
    });
  if (pricing.isFree) return t('common.free');
  return (
    <>
      {pricing.sale && pricing.price < pricing.listPrice ? (
        <s className="mr-1.5 font-normal text-text-muted">
          <span className="sr-only">{t('course.wasPrice')} </span>
          {money(pricing.listPrice)}
        </s>
      ) : null}
      {money(pricing.price)}
    </>
  );
}

/**
 * The price on a course card. The course list does not carry prices, so each
 * card reads its own (cached for a minute) and never holds the page back.
 */
export function CardPrice({ courseId }: { courseId: string }) {
  return (
    <span className="shrink-0 text-right font-semibold" data-numeric>
      <Suspense fallback={null}>
        <Price courseId={courseId} />
      </Suspense>
    </span>
  );
}
