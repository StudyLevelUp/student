'use client';

import { useAuth } from '@/api/auth';
import { queryKeys } from '@/api/query-keys';
import { useOrdersApi } from '@/api/orders';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { useQuery } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { useMoney } from '@/lib/money';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { OrderStatusBadge } from './order-status';

/** My orders, newest first. */
export function OrderList() {
  const t = useTranslations('orders');
  const tc = useTranslations('common');
  const format = useFormatter();
  const money = useMoney();
  const orders = useOrdersApi();
  const errorMessage = useErrorMessage();
  const { user } = useAuth();
  const list = useQuery({
    queryKey: queryKeys.orders(user?.id ?? null),
    queryFn: () => orders.list(),
  });

  if (list.isError) {
    return (
      <ErrorState
        title={errorMessage(list.error)}
        action={<Button onClick={() => void list.refetch()}>{tc('retry')}</Button>}
      />
    );
  }
  if (!list.data) return <Skeleton className="h-40 w-full" />;
  if (list.data.items.length === 0) {
    return (
      <EmptyState
        title={t('emptyTitle')}
        description={t('emptyText')}
        action={
          <Button asChild>
            <Link href="/courses">{t('browse')}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {list.data.items.map((order) => (
        <li key={order.id}>
          <Link
            href={routes.order(order.id)}
            className="flex flex-col gap-2 rounded-card border border-border bg-surface px-4 py-3 hover:border-primary sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="flex flex-col gap-0.5">
              <span className="font-medium">
                {order.items.map((item) => item.title).join(', ')}
              </span>
              <span className="text-sm text-text-muted">
                {t('orderNumber', { id: order.id })} ·{' '}
                {format.dateTime(new Date(order.createdAt), { dateStyle: 'medium' })}
              </span>
            </span>
            <span className="flex items-center gap-3">
              <span className="font-semibold">{money(order.total, order.currency)}</span>
              <OrderStatusBadge status={order.status} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
