'use client';

import type { OrderDto } from '@/api/orders';
import { useTranslations } from 'next-intl';
import { StatusDot } from '@/components/common/section';

const TONE = {
  PENDING: 'warning',
  PAID: 'success',
  FAILED: 'danger',
  CANCELLED: 'neutral',
  REFUNDED: 'neutral',
} as const;

/** The state of an order: a coloured dot and its word. */
export function OrderStatus({ status }: { status: OrderDto['status'] }) {
  const t = useTranslations('orders.status');
  return <StatusDot tone={TONE[status]}>{t(status)}</StatusDot>;
}
