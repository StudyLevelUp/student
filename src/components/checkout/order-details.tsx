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
import { ArrowLeft, Check, Clock, Copy, Mail, PlayCircle } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { brand } from '@/config/brand';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { OrderStatusBadge } from './order-status';
import { CourseBrief, HowToPay, OrderStepper, Panel } from './order-parts';
import { OrderSummary } from './order-summary';

/** One order: what it is for, its state, and what the student can do next. */
export function OrderDetails({ orderId }: { orderId: string }) {
  const t = useTranslations('orders');
  const tc = useTranslations('common');
  const tco = useTranslations('checkout');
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
  const day = (at: string) => format.dateTime(new Date(at), { day: 'numeric', month: 'long' });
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
    <div className="flex flex-col gap-5 md:gap-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 self-start text-text-muted">
        <Link href={routes.orders}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t('title')}
        </Link>
      </Button>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] md:text-[2.125rem]">
              {t('orderNumber', { id: data.id })}
            </h1>
            <OrderStatusBadge status={data.status} />
          </div>
          <p className="text-sm text-text-muted">
            {t('placedAt', {
              date: format.dateTime(new Date(data.createdAt), {
                dateStyle: 'long',
                timeStyle: 'short',
              }),
            })}
          </p>
        </div>
        <OrderStepper
          current={data.status === 'PAID' ? 3 : 2}
          complete={data.status === 'PAID'}
          stopped={closed ? t(`status.${closed}`) : undefined}
          className="rounded-card border border-border bg-surface px-3.5 py-3 sm:px-4 lg:w-[38rem] lg:border-0 lg:bg-transparent lg:p-0"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_23.75rem] lg:gap-6">
        <div className="flex flex-col gap-4">
          {data.status === 'PENDING' ? (
            <section className="overflow-hidden rounded-card border border-border bg-surface">
              <div className="flex items-start gap-3 border-b border-warning/25 bg-warning-soft px-4 py-3.5 md:px-5">
                <Clock aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
                <div>
                  <p className="font-semibold">{t('payByTitle', { date: day(data.expiresAt) })}</p>
                  <p className="text-sm text-text-muted">{t('payByText')}</p>
                </div>
              </div>
              <div className="flex flex-col gap-4 p-4 md:p-5">
                <h2 className="text-base font-semibold">{t('howTitle')}</h2>
                <HowToPay orderId={data.id} />
                <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:flex-wrap">
                  <Button asChild>
                    <a href={mailto}>
                      <Mail aria-hidden="true" className="size-4" />
                      {t('emailUs', { email: brand.supportEmail })}
                    </a>
                  </Button>
                  <Button variant="outline" onClick={() => void copyNumber()}>
                    <Copy aria-hidden="true" className="size-4" />
                    {t('copyNumber')}
                  </Button>
                </div>
              </div>
            </section>
          ) : null}

          {data.status === 'PAID' ? (
            <section className="flex flex-col gap-4 rounded-card bg-success-soft p-4 sm:flex-row sm:items-center md:px-5">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success text-white"
              >
                <Check className="size-5" strokeWidth={2.6} />
              </span>
              <div className="flex-1">
                <p className="font-semibold">
                  {t('paidTitle', { date: day(data.paidAt ?? data.createdAt) })}
                </p>
                <p className="text-sm text-text-muted">{t('paidSub')}</p>
              </div>
              {firstCourse ? (
                <Button asChild className="self-start sm:self-center">
                  <Link href={routes.learn(firstCourse)}>
                    <PlayCircle aria-hidden="true" className="size-5" />
                    {t('startLearning')}
                  </Link>
                </Button>
              ) : null}
            </section>
          ) : null}

          {closed ? (
            <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-4 sm:flex-row sm:items-center md:px-5">
              <div className="flex-1">
                <p className="font-semibold">
                  {t(`closedTitle.${closed}`, { date: day(closedAt) })}
                </p>
                <p className="text-sm text-text-muted">{t(`closedSub.${closed}`)}</p>
              </div>
              {firstCourse && closed !== 'REFUNDED' ? (
                <Button asChild variant="outline" className="self-start sm:self-center">
                  <Link href={routes.checkout(firstCourse)}>{t('orderAgain')}</Link>
                </Button>
              ) : null}
            </section>
          ) : null}

          {data.items.map((item) => (
            <Panel key={item.courseId} title={t('course')}>
              <CourseBrief courseId={item.courseId} compact />
            </Panel>
          ))}
        </div>

        <aside className="flex flex-col gap-2 self-start lg:sticky lg:top-24">
          <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 md:p-5">
            <h2 className="text-base font-semibold">{tco('summaryTitle')}</h2>
            <OrderSummary order={data} />
          </div>
          {data.status === 'PENDING' ? (
            <Button
              variant="ghost"
              className="self-start text-danger hover:bg-danger-soft hover:text-danger"
              onClick={() => {
                setConfirmOpen(true);
              }}
            >
              {t('cancel')}
            </Button>
          ) : null}
        </aside>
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
    </div>
  );
}
