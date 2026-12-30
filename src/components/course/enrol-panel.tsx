'use client';

import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useMoney } from '@/lib/money';
import { routes } from '@/lib/routes';
import { StatusMark } from '@/components/common/status-mark';
import { useEnrolment } from './enrolment-context';

/** The price of the course: Free, the list price, or the sale price beside the old one. */
export function CoursePrice() {
  const t = useTranslations();
  const money = useMoney();
  const { pricing, isPaid } = useEnrolment();
  if (!pricing || !isPaid) {
    return (
      <p className="text-[1.875rem] leading-tight font-semibold tracking-[-0.02em]">
        {t('common.free')}
      </p>
    );
  }
  const onSale = pricing.sale !== null && pricing.price < pricing.listPrice;
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className="text-[1.875rem] leading-tight font-semibold tracking-[-0.02em]" data-numeric>
        {money(pricing.price, pricing.currency)}
      </span>
      {onSale ? (
        <>
          <span className="text-text-muted line-through">
            <span className="sr-only">{t('course.wasPrice')} </span>
            {money(pricing.listPrice, pricing.currency)}
          </span>
          {pricing.sale?.label ? (
            <span className="rounded-chip border border-border-strong px-2 py-0.5 text-xs font-medium">
              {pricing.sale.label}
            </span>
          ) : null}
        </>
      ) : null}
    </p>
  );
}

/** The main call to action: Enrol for free, or the enrolled state. */
function EnrolAction({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('course');
  const money = useMoney();
  const { courseId, checking, isEnrolled, enrolling, enrol, isPaid, canRejoin, pricing } =
    useEnrolment();

  if (checking) return <Skeleton className="h-12 w-full" />;

  if (isEnrolled) {
    return (
      <div className="flex flex-col gap-2">
        {compact ? null : (
          <p className="inline-flex items-center gap-2 text-sm font-medium">
            <StatusMark state="done" />
            {t('enrolled')}
          </p>
        )}
        <Button asChild variant="highlight" size="lg" fullWidth>
          <Link href={routes.learn(courseId)}>
            <Play aria-hidden="true" className="size-4 fill-current" />
            {t('continue')}
          </Link>
        </Button>
      </div>
    );
  }

  if (canRejoin) {
    return (
      <div className="flex flex-col gap-2">
        <Button variant="highlight" size="lg" fullWidth loading={enrolling} onClick={enrol}>
          {t('rejoin')}
        </Button>
        {compact ? null : <p className="text-sm text-text-muted">{t('rejoinHint')}</p>}
      </div>
    );
  }

  if (isPaid && pricing) {
    return (
      <div className="flex flex-col gap-2">
        <Button variant="highlight" size="lg" fullWidth onClick={enrol}>
          {t('buyFor', { price: money(pricing.price, pricing.currency) })}
        </Button>
        {compact ? null : <p className="text-sm text-text-muted">{t('buyHint')}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="highlight" size="lg" fullWidth loading={enrolling} onClick={enrol}>
        {t('enrolFree')}
      </Button>
      {compact ? null : <p className="text-sm text-text-muted">{t('enrolHint')}</p>}
    </div>
  );
}

/** Desktop: sticky card beside the content. */
export function EnrolCard({ children, footer }: { children?: ReactNode; footer?: ReactNode }) {
  return (
    <div className="hidden flex-col gap-4 lg:flex">
      {children}
      <EnrolAction />
      {footer}
    </div>
  );
}

/** Phones and tablets: fixed bar above the bottom navigation. */
export function EnrolBar() {
  return (
    <div className="fixed inset-x-0 bottom-[calc(3.8125rem+env(safe-area-inset-bottom))] z-30 border-t border-border bg-surface p-3 md:bottom-0 lg:hidden">
      <div className="mx-auto max-w-xl">
        <EnrolAction compact />
      </div>
    </div>
  );
}
