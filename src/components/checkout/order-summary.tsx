'use client';

import type { OrderQuoteDto } from '@/api/orders';
import { useTranslations } from 'next-intl';
import { useMoney } from '@/lib/money';

/** The lines and totals of a quote or an order. */
export function OrderSummary({
  order,
  large = false,
}: {
  order: OrderQuoteDto;
  /** The big total of the checkout. */
  large?: boolean;
}) {
  const t = useTranslations('checkout');
  const money = useMoney();
  const row = (label: string, amount: number, minus = false) => (
    <div className="flex items-center justify-between gap-4">
      <dt>{label}</dt>
      <dd>
        {minus ? '− ' : ''}
        {money(amount, order.currency)}
      </dd>
    </div>
  );
  return (
    <div className="flex flex-col gap-3 text-ui">
      {/* One course is named in the course card beside it; several get a line each. */}
      {order.items.length > 1 ? (
        <ul className="flex flex-col gap-2 border-b border-border pb-3">
          {order.items.map((item) => (
            <li key={item.courseId} className="flex items-start justify-between gap-4">
              <span className="font-medium">{item.title}</span>
              <span className="shrink-0">{money(item.listPrice, order.currency)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <dl className="flex flex-col gap-2">
        {row(t('subtotal'), order.subtotal)}
        {order.saleDiscount > 0 ? row(t('saleDiscount'), order.saleDiscount, true) : null}
        {order.promoDiscount > 0
          ? row(t('promoDiscount', { code: order.promoCode ?? '' }), order.promoDiscount, true)
          : null}
        <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-border pt-3 font-semibold">
          <dt>{t('total')}</dt>
          <dd className={large ? 'text-[1.625rem] leading-tight tracking-[-0.02em]' : undefined}>
            {money(order.total, order.currency)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
