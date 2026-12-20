'use client';

import type { OrderQuoteDto } from '@/api/orders';
import { useTranslations } from 'next-intl';
import { useMoney } from '@/lib/money';

/** The lines and totals of a quote or an order. */
export function OrderSummary({ order }: { order: OrderQuoteDto }) {
  const t = useTranslations('checkout');
  const money = useMoney();
  const row = (label: string, amount: number, minus = false) => (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-text-muted">{label}</dt>
      <dd className={minus ? 'text-success' : undefined}>
        {minus ? '− ' : ''}
        {money(amount, order.currency)}
      </dd>
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-2">
        {order.items.map((item) => (
          <li key={item.courseId} className="flex items-start justify-between gap-4">
            <span className="font-medium">{item.title}</span>
            <span className="shrink-0">{money(item.listPrice, order.currency)}</span>
          </li>
        ))}
      </ul>
      <dl className="flex flex-col gap-2 border-t border-border pt-4 text-sm">
        {row(t('subtotal'), order.subtotal)}
        {order.saleDiscount > 0 ? row(t('saleDiscount'), order.saleDiscount, true) : null}
        {order.promoDiscount > 0
          ? row(t('promoDiscount', { code: order.promoCode ?? '' }), order.promoDiscount, true)
          : null}
        <div className="flex items-center justify-between gap-4 border-t border-border pt-3 text-base font-bold">
          <dt>{t('total')}</dt>
          <dd>{money(order.total, order.currency)}</dd>
        </div>
      </dl>
    </div>
  );
}
