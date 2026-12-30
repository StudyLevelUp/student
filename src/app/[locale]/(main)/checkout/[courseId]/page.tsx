import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { PageFrame } from '@/components/common/page';
import { RequireAuth } from '@/shared/components/require-auth';
import { Checkout } from '@/components/checkout/checkout';
import { parseId } from '@/lib/server-api';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('checkout');
  return { title: t('title'), robots: { index: false } };
}

/** Buy a paid course. */
export default async function CheckoutPage({ params }: PageProps<'/[locale]/checkout/[courseId]'>) {
  const { courseId } = await params;
  if (parseId(courseId) === null) notFound();
  return (
    <PageFrame className="md:gap-8">
      <RequireAuth>
        <Checkout courseId={courseId} />
      </RequireAuth>
    </PageFrame>
  );
}
