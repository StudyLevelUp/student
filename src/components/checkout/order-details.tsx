'use client';

import { useAuth } from '@/api/auth';
import { queryKeys } from '@/api/query-keys';
import { useOrdersApi } from '@/api/orders';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Clock, PlayCircle } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { brand } from '@/config/brand';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { OrderStatusBadge } from './order-status';
import { OrderSummary } from './order-summary';

/** One order: what it is for, its state, and what the student can do next. */
export function OrderDetails({ orderId }: { orderId: string }) {
  const t = useTranslations('orders');
  const tc = useTranslations('common');
  const format = useFormatter();
  const orders = useOrdersApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const { user } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const order = useQuery({
    queryKey: queryKeys.order(orderId),
    queryFn: () => orders.get(orderId),
    // A waiting order may be paid at any time: look again now and then.
    refetchInterval: (query) => (query.state.data?.status === 'PENDING' ? 30_000 : false),
  });

  const cancel = useMutation({
    mutationFn: () => orders.cancel(orderId),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.order(orderId), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders(user?.id ?? null) });
      setConfirmOpen(false);
      toast.success(t('cancelled'));
    },
    onError: (error) => {
      setConfirmOpen(false);
      toast.error(errorMessage(error));
      void order.refetch();
    },
  });

  if (order.isError) {
    return (
      <ErrorState
        title={errorMessage(order.error)}
        action={<Button onClick={() => void order.refetch()}>{tc('retry')}</Button>}
      />
    );
  }
  if (!order.data) return <Skeleton className="h-72 w-full" />;

  const data = order.data;
  const firstCourse = data.items[0]?.courseId;
  // A pending order past its deadline (as of the last check, every 30 s) is
  // closed by the API on its next look.
  const expired =
    data.status === 'PENDING' && new Date(data.expiresAt).getTime() < order.dataUpdatedAt;

  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href={routes.orders}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t('title')}
        </Link>
      </Button>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold md:text-3xl">{t('orderNumber', { id: data.id })}</h1>
        <OrderStatusBadge status={data.status} />
      </div>

      {data.status === 'PENDING' && !expired ? (
        <section className="flex flex-col gap-2 rounded-card border border-warning/40 bg-warning-soft px-5 py-4">
          <p className="inline-flex items-center gap-2 font-semibold">
            <Clock aria-hidden="true" className="size-5" />
            {t('pendingTitle')}
          </p>
          <p>
            {t('pendingText', {
              time: format.dateTime(new Date(data.expiresAt), { timeStyle: 'short' }),
              email: brand.supportEmail,
              id: data.id,
            })}
          </p>
        </section>
      ) : null}
      {expired ? (
        <p className="rounded-card bg-surface-muted px-5 py-4">{t('expiredText')}</p>
      ) : null}
      {data.status === 'PAID' ? (
        <section className="flex flex-col gap-3 rounded-card bg-accent-soft px-5 py-4">
          <p className="font-semibold text-accent-dark">{t('paidText')}</p>
          {firstCourse ? (
            <Button asChild className="self-start">
              <Link href={routes.learn(firstCourse)}>
                <PlayCircle aria-hidden="true" className="size-5" />
                {t('startLearning')}
              </Link>
            </Button>
          ) : null}
        </section>
      ) : null}

      <section className="rounded-card border border-border bg-surface p-5 shadow-soft">
        <OrderSummary order={data} />
        <p className="mt-4 text-sm text-text-muted">
          {t('placedAt', {
            date: format.dateTime(new Date(data.createdAt), {
              dateStyle: 'medium',
              timeStyle: 'short',
            }),
          })}
        </p>
      </section>

      {data.status === 'PENDING' && !expired ? (
        <Button
          variant="outline"
          className="self-start"
          onClick={() => {
            setConfirmOpen(true);
          }}
        >
          {t('cancel')}
        </Button>
      ) : null}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t('cancelTitle')}
        description={t('cancelText')}
        confirmLabel={t('cancel')}
        cancelLabel={t('keep')}
        loading={cancel.isPending}
        onConfirm={() => {
          cancel.mutate();
        }}
      />
    </div>
  );
}
