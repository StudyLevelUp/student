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
import { Copy, Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { brand } from '@/config/brand';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { PageHeader } from '@/components/common/page';
import { ActionBanner } from '@/components/common/section';
import { CourseBrief, HowToPay } from './order-parts';
import { OrderSummary } from './order-summary';
import { useDateFormat } from '@/lib/use-date-format';

/** One order: what it is for, its state, and what the student can do next. */
export function OrderDetails({ orderId }: { orderId: string }) {
  const t = useTranslations('orders');
  const tc = useTranslations('common');
  const tco = useTranslations('checkout');
  const formatDate = useDateFormat();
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
  if (!order.data) return <Skeleton className="h-72 w-full rounded-card" />;

  const data = order.data;
  const firstCourse = data.items[0]?.courseId;
  const day = (at: string) => formatDate(at, { dateStyle: 'long' });
  const closed =
    data.status === 'CANCELLED' || data.status === 'FAILED' || data.status === 'REFUNDED'
      ? data.status
      : null;
  const closedAt = data.closedAt ?? data.createdAt;

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(`#${data.id}`);
      toast.success(t('copied'));
    } catch {
      toast.error(t('copyFailed', { id: data.id }));
    }
  };
  const mailto = `mailto:${brand.supportEmail}?subject=${encodeURIComponent(
    t('emailSubject', { id: data.id }),
  )}`;

  return (
    <>
      <PageHeader
        back={{ href: routes.orders, label: t('title') }}
        title={t('orderNumber', { id: data.id })}
        description={t('placedAt', {
          date: formatDate(data.createdAt, { dateStyle: 'long' }),
        })}
      />

      {data.status === 'PENDING' ? (
        <ActionBanner
          title={t('payByTitle', { date: day(data.expiresAt) })}
          text={t('payByText')}
          action={
            <>
              <Button
                variant="outline"
                className="border-text bg-transparent hover:bg-highlight-hover"
                onClick={() => void copyNumber()}
              >
                <Copy aria-hidden="true" className="size-4" />
                {t('copyNumber')}
              </Button>
              <Button asChild>
                <a href={mailto}>
                  <Mail aria-hidden="true" className="size-4" />
                  {t('emailUs')}
                </a>
              </Button>
            </>
          }
        />
      ) : null}
      {data.status === 'PAID' ? (
        <ActionBanner
          title={t('paidTitle', { date: day(data.paidAt ?? data.createdAt) })}
          text={t('paidSub')}
          action={
            firstCourse ? (
              <Button asChild>
                <Link href={routes.learn(firstCourse)}>{t('startLearning')}</Link>
              </Button>
            ) : undefined
          }
        />
      ) : null}

      <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_23.75rem]">
        {data.status === 'PENDING' ? <HowToPay title={t('howTitle')} orderId={data.id} /> : null}
        {closed ? (
          <section className="flex flex-col items-start gap-1">
            <h2 className="text-[1.0625rem] font-semibold">
              {t(`closedTitle.${closed}`, { date: day(closedAt) })}
            </h2>
            <p className="text-ui text-text-muted">{t(`closedSub.${closed}`)}</p>
            {firstCourse && closed !== 'REFUNDED' ? (
              <Button asChild className="mt-3">
                <Link href={routes.checkout(firstCourse)}>{t('orderAgain')}</Link>
              </Button>
            ) : null}
          </section>
        ) : null}

        <section aria-label={tco('summaryTitle')} className="flex min-w-0 flex-col gap-4">
          {data.items.map((item) => (
            <CourseBrief key={item.courseId} courseId={item.courseId} title={item.title} />
          ))}
          <div className="rounded-card border border-border bg-surface px-5 py-4">
            <OrderSummary order={data} />
          </div>
          {data.status === 'PENDING' ? (
            <Button
              variant="ghost"
              className="-ml-3 self-start text-danger hover:bg-danger-soft hover:text-danger"
              onClick={() => {
                setConfirmOpen(true);
              }}
            >
              {t('cancel')}
            </Button>
          ) : null}
        </section>
      </div>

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
    </>
  );
}
