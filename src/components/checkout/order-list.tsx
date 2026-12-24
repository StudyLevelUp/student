'use client';

import { useAuth } from '@/api/auth';
import { queryKeys } from '@/api/query-keys';
import { useOrdersApi, type OrderDto } from '@/api/orders';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { cn } from '@/ui/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Clock, Mail, ReceiptText } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import { useMoney } from '@/lib/money';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { OrderStatusBadge } from './order-status';

type Tab = 'all' | 'waiting' | 'paid' | 'closed';
const TABS: readonly Tab[] = ['all', 'waiting', 'paid', 'closed'];
const IN_TAB: Record<Tab, (order: OrderDto) => boolean> = {
  all: () => true,
  waiting: (order) => order.status === 'PENDING',
  paid: (order) => order.status === 'PAID',
  closed: (order) => !['PENDING', 'PAID'].includes(order.status),
};
/** Order | course | placed | total | status | arrow, on laptops. */
const COLUMNS = 'md:grid md:grid-cols-[4rem_minmax(0,1fr)_7.5rem_6.5rem_16rem_1.25rem] md:gap-4';

/** What else to know about an order, under its course name. */
function useOrderNote() {
  const t = useTranslations('orders');
  const format = useFormatter();
  const day = (at: string) => format.dateTime(new Date(at), { day: 'numeric', month: 'short' });
  return (order: OrderDto) => {
    if (order.status === 'PENDING') return t('payBy', { date: day(order.expiresAt) });
    if (order.status === 'PAID') {
      if (order.promoCode && order.total === 0) return t('promoUsed', { code: order.promoCode });
      return t('paidOn', { date: day(order.paidAt ?? order.createdAt) });
    }
    return order.closedAt ? t('closedOn', { date: day(order.closedAt) }) : '';
  };
}

function OrderRow({ order }: { order: OrderDto }) {
  const t = useTranslations('orders');
  const format = useFormatter();
  const money = useMoney();
  const note = useOrderNote()(order);
  const waiting = order.status === 'PENDING';
  const title = order.items.map((item) => item.title).join(', ');
  const placed = format.dateTime(new Date(order.createdAt), { dateStyle: 'medium' });

  return (
    <li
      className={cn(
        'relative flex flex-col gap-2 border-t border-border px-4 py-3.5 first:border-t-0 md:items-center md:px-5 md:py-4',
        COLUMNS,
        waiting ? 'bg-warning-soft/40' : 'hover:bg-background',
      )}
    >
      <div className="flex items-center justify-between gap-3 md:contents">
        <span
          className="text-sm text-text-muted md:text-base md:font-semibold md:text-text"
          data-numeric
        >
          <span className="font-semibold text-text">#{order.id}</span>
          <span className="md:hidden"> · {placed}</span>
        </span>
        <span className="md:hidden">
          <OrderStatusBadge status={order.status} />
        </span>
      </div>
      <div className="flex min-w-0 flex-col">
        <Link
          href={routes.order(order.id)}
          className="leading-snug font-medium after:absolute after:inset-0 after:content-[''] hover:text-primary-hover md:truncate"
        >
          <span className="sr-only">{t('orderNumber', { id: order.id })}: </span>
          {title}
        </Link>
        {note ? <span className="text-[0.8125rem] text-text-muted">{note}</span> : null}
      </div>
      <span className="hidden text-sm text-text-muted md:block">{placed}</span>
      <span className="text-[0.9375rem] font-semibold md:text-right" data-numeric>
        {money(order.total, order.currency)}
      </span>
      <span className="hidden items-center justify-end gap-3 md:flex">
        <OrderStatusBadge status={order.status} />
        {waiting ? (
          <span className="text-sm font-semibold whitespace-nowrap text-primary">
            {t('howToPay')}
          </span>
        ) : null}
      </span>
      <ChevronRight aria-hidden="true" className="hidden size-4 text-text-muted md:block" />
    </li>
  );
}

/** My orders, newest first: a summary, tabs by state and one row per order. */
export function OrderList() {
  const t = useTranslations('orders');
  const tc = useTranslations('common');
  const format = useFormatter();
  const orders = useOrdersApi();
  const errorMessage = useErrorMessage();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('all');
  const list = useQuery({
    queryKey: queryKeys.orders(user?.id ?? null),
    queryFn: () => orders.list(),
  });

  const band = (aside?: ReactNode, tabs?: ReactNode) => (
    <section className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-col px-4 pt-7 md:px-6 md:pt-11">
        <div className="flex flex-col gap-4 pb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8 md:pb-7">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] md:text-[2.5rem]">
              {t('title')}
            </h1>
            <p className="max-w-xl text-text-muted md:text-[1.0625rem]">{t('lead')}</p>
          </div>
          {aside}
        </div>
        {tabs}
      </div>
    </section>
  );
  const content = 'mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 md:px-6 md:py-8';

  if (list.isError) {
    return (
      <>
        {band()}
        <div className={content}>
          <ErrorState
            title={errorMessage(list.error)}
            action={<Button onClick={() => void list.refetch()}>{tc('retry')}</Button>}
          />
        </div>
      </>
    );
  }
  if (!list.data) {
    return (
      <>
        {band()}
        <div className={content}>
          <Skeleton className="h-64 w-full rounded-card" />
        </div>
      </>
    );
  }
  const items = list.data.items;
  if (items.length === 0) {
    return (
      <>
        {band()}
        <div className={content}>
          <NoOrders />
        </div>
      </>
    );
  }

  const waiting = items.filter(IN_TAB.waiting);
  const firstWaiting = waiting[0];
  const labels: Record<Tab, string> = {
    all: t('tabAll'),
    waiting: t('tabWaiting'),
    paid: t('tabPaid'),
    closed: t('tabClosed'),
  };

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        setTab(value as Tab);
      }}
    >
      {band(
        undefined,
        <TabsList aria-label={t('tabs')} className="-mx-4 px-4 shadow-none sm:mx-0 sm:px-0">
          {TABS.map((name) => (
            <TabsTrigger key={name} value={name} className="group/tab min-h-12 px-3.5">
              {labels[name]}
              <span
                className="inline-flex h-5 min-w-[1.375rem] items-center justify-center rounded-full bg-surface-muted px-1.5 text-xs font-semibold text-text-muted group-data-[state=active]/tab:bg-primary-soft group-data-[state=active]/tab:text-primary"
                data-numeric
              >
                {items.filter(IN_TAB[name]).length}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>,
      )}
      <div className={content}>
        {firstWaiting ? (
          <section className="flex flex-col gap-3 rounded-card border border-warning/40 bg-warning-soft px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 md:px-5">
            <Clock aria-hidden="true" className="hidden size-5 shrink-0 text-warning sm:block" />
            <p className="flex-1">
              <strong className="font-semibold">
                {t('waitingBanner', { id: firstWaiting.id })}
              </strong>{' '}
              <span className="text-sm text-text-muted">
                {t('waitingBannerText', {
                  date: format.dateTime(new Date(firstWaiting.expiresAt), {
                    day: 'numeric',
                    month: 'long',
                  }),
                })}
              </span>
            </p>
            <Button asChild className="self-start sm:self-center">
              <Link href={routes.order(firstWaiting.id)}>{t('howToPay')}</Link>
            </Button>
          </section>
        ) : null}

        {TABS.map((name) => {
          const shown = items.filter(IN_TAB[name]);
          return (
            <TabsContent key={name} value={name} className="pt-0">
              {shown.length === 0 ? (
                <p className="rounded-card border border-dashed border-border-strong bg-surface px-5 py-10 text-center text-text-muted">
                  {t('emptyTab')}
                </p>
              ) : (
                <div className="overflow-hidden rounded-card border border-border bg-surface">
                  <div
                    aria-hidden="true"
                    className={cn(
                      'hidden bg-background px-5 py-3 text-[0.8125rem] font-semibold text-text-muted',
                      COLUMNS,
                    )}
                  >
                    <span>{t('colOrder')}</span>
                    <span>{t('colCourse')}</span>
                    <span>{t('colPlaced')}</span>
                    <span className="text-right">{t('colTotal')}</span>
                    <span className="text-right">{t('colStatus')}</span>
                    <span />
                  </div>
                  <ul>
                    {shown.map((order) => (
                      <OrderRow key={order.id} order={order} />
                    ))}
                  </ul>
                </div>
              )}
            </TabsContent>
          );
        })}

        <p className="flex items-start gap-2 text-sm text-text-muted">
          <Mail aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {t('helpLine', { email: brand.supportEmail })}
        </p>
      </div>
    </Tabs>
  );
}

/** No orders yet: what this page will hold, how buying works, and where to go. */
function NoOrders() {
  const t = useTranslations('orders');
  const steps = [
    { title: t('emptyStep1'), text: t('emptyStep1Text') },
    { title: t('emptyStep2'), text: t('emptyStep2Text') },
    { title: t('emptyStep3'), text: t('emptyStep3Text') },
  ];
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface shadow-soft">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center md:px-6">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent-dark"
        >
          <ReceiptText className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="font-semibold">{t('emptyTitle')}</h2>
          <p className="text-sm text-text-muted">{t('emptyText')}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={routes.myCourses}>{t('emptyMyCourses')}</Link>
          </Button>
          <Button asChild>
            <Link href={routes.courses}>{t('browse')}</Link>
          </Button>
        </div>
      </div>
      <div className="border-t border-border bg-surface-muted/60 px-5 py-5 md:px-6">
        <h3 className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
          {t('emptyHowTitle')}
        </h3>
        <ol className="mt-3 grid gap-4 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface text-sm font-semibold"
              >
                {index + 1}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-semibold">{step.title}</span>
                <span className="text-sm text-text-muted">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
