import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { RequireAuth } from '@/shared/components/require-auth';
import { OrderList } from '@/components/checkout/order-list';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('orders');
  return { title: t('title'), robots: { index: false } };
}

/** My orders. */
export default async function OrdersPage() {
  const t = await getTranslations('orders');
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:py-8">
      <h1 className="text-2xl font-bold md:text-3xl">{t('title')}</h1>
      <RequireAuth>
        <OrderList />
      </RequireAuth>
    </div>
  );
}
