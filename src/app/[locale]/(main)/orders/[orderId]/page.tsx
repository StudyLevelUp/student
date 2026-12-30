import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { PageFrame } from '@/components/common/page';
import { RequireAuth } from '@/shared/components/require-auth';
import { OrderDetails } from '@/components/checkout/order-details';
import { parseId } from '@/lib/server-api';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('orders');
  return { title: t('detailTitle'), robots: { index: false } };
}

/** One of my orders. */
export default async function OrderPage({ params }: PageProps<'/[locale]/orders/[orderId]'>) {
  const { orderId } = await params;
  if (parseId(orderId) === null) notFound();
  return (
    <PageFrame className="md:gap-8">
      <RequireAuth>
        <OrderDetails orderId={orderId} />
      </RequireAuth>
    </PageFrame>
  );
}
