'use client';

import { useAuth } from '@/api/auth';
import { queryKeys } from '@/api/query-keys';
import { useOrdersApi, type OrderDto } from '@/api/orders';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { cn } from '@/ui/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { brand } from '@/config/brand';
import { useMoney } from '@/lib/money';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { PageHeader } from '@/components/common/page';
import { ActionBanner } from '@/components/common/section';
import { OrderStatus } from './order-status';
import { useDateFormat } from '@/lib/use-date-format';

type Tab = 'all' | 'waiting' | 'paid' | 'closed';
const TABS: readonly Tab[] = ['all', 'waiting', 'paid', 'closed'];
const IN_TAB: Record<Tab, (order: OrderDto) => boolean> = {
  all: () => true,
  waiting: (order) => order.status === 'PENDING',
  paid: (order) => order.status === 'PAID',
  closed: (order) => !['PENDING', 'PAID'].includes(order.status),
};
/** Order | course | placed | total | status | link, on laptops. */
const COLUMNS =
  'md:grid md:grid-cols-[4.75rem_minmax(0,1fr)_10rem_6.5rem_12rem_5.5rem] md:items-center md:gap-5';

/** What else to know about an order, under its course name. */
function useOrderNote() {
  const t = useTranslations('orders');
  const formatDate = useDateFormat();
  const day = (at: string) => formatDate(at, { day: 'numeric', month: 'long' });
  return (order: OrderDto) => {
    if (order.status === 'PENDING') return t('payBy', { date: day(order.expiresAt) });
    if (order.status === 'PAID') {
      return order.promoCode && order.total === 0
        ? t('promoUsed', { code: order.promoCode })
        : null;
    }
    return order.closedAt ? t('closedOn', { date: day(order.closedAt) }) : null;
  };
}

function OrderRow({ order }: { order: OrderDto }) {
  const t = useTranslations('orders');
  const formatDate = useDateFormat();
  const money = useMoney();
  const note = useOrderNote()(order);
  const placed = formatDate(order.createdAt, { dateStyle: 'long' });

  return (
    <li
      className={cn(
        'relative flex flex-col gap-1 px-4 py-3.5 text-ui hover:bg-surface-muted md:min-h-13 md:px-5 md:py-3',
        COLUMNS,
      )}
    >
      <span className="flex justify-between gap-3 text-sm md:contents">
        <span className="font-mono">#{order.id}</span>
        <span className="text-text-muted md:hidden">{placed}</span>
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="font-medium">{order.items.map((item) => item.title).join(', ')}</span>
        {note ? <span className="text-sm text-text-muted">{note}</span> : null}
      </span>
      <span className="hidden text-text-muted md:block">{placed}</span>
      <span className="flex items-center justify-between gap-3 md:contents">
        <span className="md:text-right">{money(order.total, order.currency)}</span>
        <OrderStatus status={order.status} />
      </span>
      {/* The link covers the whole row. */}
      <Link
        href={routes.order(order.id)}
        className="text-sm underline underline-offset-4 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-text max-md:sr-only md:text-right"
      >
        {t('viewOrder')}
        <span className="sr-only"> #{order.id}</span>
      </Link>
    </li>
  );
}

/** My orders, newest first: a summary, tabs by state and one row per order. */
export function OrderList() {
  const t = useTranslations('orders');
  const tc = useTranslations('common');
  const formatDate = useDateFormat();
  const orders = useOrdersApi();
  const errorMessage = useErrorMessage();
  const money = useMoney();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('all');
  const list = useQuery({
    queryKey: queryKeys.orders(user?.id ?? null),
    queryFn: () => orders.list(),
  });

  const header = <PageHeader title={t('title')} description={t('lead')} />;

  if (list.isError) {
    return (
      <>
        {header}
        <ErrorState
          title={errorMessage(list.error)}
          action={<Button onClick={() => void list.refetch()}>{tc('retry')}</Button>}
        />
      </>
    );
  }
  if (!list.data) {
    return (
      <>
        {header}
        <Skeleton className="h-64 w-full rounded-card" />
      </>
    );
  }
  const items = list.data.items;
  if (items.length === 0) {
    return (
      <>
        {header}
        <EmptyState
          drawing="order"
          title={t('emptyTitle')}
          description={t('emptyText')}
          action={
            <Button asChild>
              <Link href={routes.courses}>{t('browse')}</Link>
            </Button>
          }
        />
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
    <>
      {header}
      {firstWaiting ? (
        <ActionBanner
          title={t('waitingBanner', { id: firstWaiting.id })}
          text={t('waitingBannerText', {
            course: firstWaiting.items.map((item) => item.title).join(', '),
            total: money(firstWaiting.total, firstWaiting.currency),
            date: formatDate(firstWaiting.expiresAt, { dateStyle: 'long' }),
          })}
          action={
            <Button asChild>
              <Link href={routes.order(firstWaiting.id)}>{t('howToPay')}</Link>
            </Button>
          }
        />
      ) : null}
      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value as Tab);
        }}
        className="flex flex-col gap-5"
      >
        <TabsList aria-label={t('tabs')}>
          {TABS.map((name) => (
            <TabsTrigger key={name} value={name} className="px-3.5">
              {labels[name]}
              <span className="text-xs font-normal text-text-muted">
                {items.filter(IN_TAB[name]).length}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map((name) => {
          const shown = items.filter(IN_TAB[name]);
          return (
            <TabsContent key={name} value={name} className="pt-0">
              {shown.length === 0 ? (
                <p className="py-6 text-ui text-text-muted">{t('emptyTab')}</p>
              ) : (
                <div className="overflow-hidden rounded-card border border-border bg-surface">
                  <div
                    aria-hidden="true"
                    className={cn(
                      'hidden border-b border-border bg-surface-muted px-5 py-2.5 text-[0.8125rem] text-text-muted',
                      COLUMNS,
                    )}
                  >
                    <span>{t('colOrder')}</span>
                    <span>{t('colCourse')}</span>
                    <span>{t('colPlaced')}</span>
                    <span className="text-right">{t('colTotal')}</span>
                    <span>{t('colStatus')}</span>
                    <span />
                  </div>
                  <ul className="divide-y divide-border">
                    {shown.map((order) => (
                      <OrderRow key={order.id} order={order} />
                    ))}
                  </ul>
                </div>
              )}
            </TabsContent>
          );
        })}
        <p className="text-sm text-text-muted">
          {t.rich('helpLine', {
            email: brand.supportEmail,
            link: (chunks) => (
              <a
                href={`mailto:${brand.supportEmail}`}
                className="text-text underline underline-offset-4 hover:no-underline"
              >
                {chunks}
              </a>
            ),
          })}
        </p>
      </Tabs>
    </>
  );
}
