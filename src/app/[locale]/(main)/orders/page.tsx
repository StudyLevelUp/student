import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { RequireAuth } from '@/shared/components/require-auth';
import { OrderList } from '@/components/checkout/order-list';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('orders');
  return { title: t('title'), robots: { index: false } };
}

/** My orders. */
export default function OrdersPage() {
  return (
    // The list's grey area runs down to the footer.
    <div className="-mb-16 pb-16">
      <RequireAuth>
        <OrderList />
      </RequireAuth>
    </div>
  );
}
