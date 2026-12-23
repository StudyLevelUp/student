import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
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
    <div className="mx-auto w-full max-w-[1080px] px-4 py-5 md:px-6 md:py-8">
      <RequireAuth>
        <OrderDetails orderId={orderId} />
      </RequireAuth>
    </div>
  );
}
