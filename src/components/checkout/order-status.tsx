'use client';

import type { OrderDto } from '@/api/orders';
import { Badge } from '@/ui/components/badge';
import { useTranslations } from 'next-intl';

const TONE = {
  PENDING: 'warning',
  PAID: 'success',
  FAILED: 'danger',
  CANCELLED: 'neutral',
  REFUNDED: 'neutral',
} as const;

/** The state of an order as a small coloured label. */
export function OrderStatusBadge({ status }: { status: OrderDto['status'] }) {
  const t = useTranslations('orders.status');
  return <Badge tone={TONE[status]}>{t(status)}</Badge>;
}
