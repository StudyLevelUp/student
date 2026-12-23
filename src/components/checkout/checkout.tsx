'use client';

import { useAuth } from '@/api/auth';
import { isApiError } from '@/api/core';
import { useEnrolmentsApi } from '@/api/enrolments';
import { useOrdersApi, type OrderQuoteDto } from '@/api/orders';
import { queryKeys } from '@/api/query-keys';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { FieldMessage, Input, Label } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  Clock,
  Mail,
  ShieldCheck,
  ShoppingCart,
  TicketPercent,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { brand } from '@/config/brand';
import { useMoney } from '@/lib/money';
import { CourseBrief, HowToPay, OrderStepper, Panel } from './order-parts';
import { OrderSummary } from './order-summary';

const PROMO_ERRORS = [
  'PROMO_CODE_INVALID',
  'PROMO_CODE_EXHAUSTED',
  'PROMO_CODE_NOT_APPLICABLE',
] as const;

/**
 * Checkout for one paid course: the price with any sale, an optional promo
 * code, then the order. A total of 0 enrols at once; otherwise the order
 * page shows that it waits for payment.
 *
 * Nothing to buy: a student who owns the course (bought it, or joined while it
 * was free, then left) rejoins it for free, and a free course is joined
 * directly. An order already waiting for payment is shown instead of a second.
 */
export function Checkout({ courseId }: { courseId: string }) {
  const t = useTranslations('checkout');
  const tc = useTranslations('common');
  const orders = useOrdersApi();
  const enrolments = useEnrolmentsApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const { user } = useAuth();
  const money = useMoney();
  const [codeInput, setCodeInput] = useState('');
  const [promoError, setPromoError] = useState<string | null>(null);
  /** The promo code the API accepted, with the price it gives. */
  const [applied, setApplied] = useState<{ code: string; quote: OrderQuoteDto } | null>(null);
  const autoJoined = useRef(false);

  const refreshCourseState = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.orders(user?.id ?? null) }),
      queryClient.invalidateQueries({ queryKey: ['course'] }),
      queryClient.invalidateQueries({ queryKey: ['my-courses'] }),
      queryClient.invalidateQueries({ queryKey: ['continue-learning'] }),
    ]);

  const quote = useQuery({
    queryKey: ['order-quote', courseId],
    queryFn: () => orders.quote({ courseIds: [courseId] }),
    retry: false,
  });
  const myOrders = useQuery({
    queryKey: queryKeys.orders(user?.id ?? null),
    queryFn: () => orders.list(),
  });
  const waitingOrder = myOrders.data?.items.find(
    (order) => order.status === 'PENDING' && order.items.some((item) => item.courseId === courseId),
  );
  const shown = applied?.quote ?? quote.data;
  const promoCode = applied?.code;

  /** Free enrolment: rejoining a course the student owns, or a free course. */
  const join = useMutation({
    mutationFn: () => enrolments.enrol(courseId),
    onSuccess: async () => {
      await refreshCourseState();
      toast.success(t('joinedToast'));
      router.replace(routes.learn(courseId));
    },
    onError: (error) => {
      if (isApiError(error, 'ENROLMENT_ALREADY_EXISTS')) {
        router.replace(routes.learn(courseId));
        return;
      }
      toast.error(errorMessage(error));
    },
  });

  const owned = quote.isError && isApiError(quote.error, 'COURSE_ALREADY_OWNED');
  const isFree = quote.isError && isApiError(quote.error, 'COURSE_IS_FREE');

  // Owned already: nothing to pay, so rejoin straight away.
  useEffect(() => {
    if (!owned || autoJoined.current) return;
    autoJoined.current = true;
    join.mutate();
  }, [owned, join]);

  const applyPromo = useMutation({
    mutationFn: (code: string) => orders.quote({ courseIds: [courseId], promoCode: code }),
    onSuccess: (result, code) => {
      setApplied({ code, quote: result });
    },
    onError: (error) => {
      setApplied(null);
      setPromoError(errorMessage(error));
    },
  });

  const place = useMutation({
    mutationFn: () => orders.place({ courseIds: [courseId], ...(promoCode ? { promoCode } : {}) }),
    onSuccess: async (order) => {
      await refreshCourseState();
      if (order.status === 'PAID') {
        toast.success(t('enrolledToast'));
        router.replace(routes.learn(courseId));
      } else {
        router.replace(routes.order(order.id));
      }
    },
    onError: (error) => {
      if (isApiError(error, 'COURSE_ALREADY_OWNED') || isApiError(error, 'COURSE_IS_FREE')) {
        join.mutate();
        return;
      }
      if (isApiError(error, 'ENROLMENT_ALREADY_EXISTS')) {
        router.replace(routes.learn(courseId));
        return;
      }
      // The code was used up or changed since it was applied: drop it.
      if (PROMO_ERRORS.some((code) => isApiError(error, code))) {
        setApplied(null);
        setPromoError(errorMessage(error));
        return;
      }
      toast.error(errorMessage(error));
    },
  });

  const applyCode = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = codeInput.trim();
    setPromoError(null);
    if (code === '') {
      setApplied(null);
      return;
    }
    applyPromo.mutate(code);
  };

  if (owned) {
    if (join.isError) {
      return (
        <ErrorState
          title={errorMessage(join.error)}
          action={
            <Button
              loading={join.isPending}
              onClick={() => {
                join.mutate();
              }}
            >
              {t('rejoin')}
            </Button>
          }
        />
      );
    }
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-24 text-text-muted">
        <Skeleton className="h-6 w-48" />
        <p>{t('rejoining')}</p>
      </div>
    );
  }

  if (isFree) {
    return (
      <ErrorState
        title={t('courseIsFree')}
        action={
          <Button
            loading={join.isPending}
            onClick={() => {
              join.mutate();
            }}
          >
            {t('enrolFree')}
          </Button>
        }
      />
    );
  }

  if (quote.isError) {
    return (
      <ErrorState
        title={errorMessage(quote.error)}
        action={<Button onClick={() => void quote.refetch()}>{tc('retry')}</Button>}
      />
    );
  }

  const saved = shown ? shown.saleDiscount + shown.promoDiscount : 0;

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 self-start text-text-muted"
        onClick={() => {
          router.back();
        }}
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('backToCourse')}
      </Button>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] md:text-[2.125rem]">
          {t('title')}
        </h1>
        <OrderStepper
          current={0}
          className="rounded-card border border-border bg-surface px-3.5 py-3 sm:px-4 lg:w-[38rem] lg:border-0 lg:bg-transparent lg:p-0"
        />
      </div>

      {waitingOrder ? (
        <section className="flex flex-col gap-3 rounded-card border border-warning/40 bg-warning-soft px-5 py-4 sm:flex-row sm:items-center sm:gap-4">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-control bg-surface text-warning"
          >
            <Clock className="size-5" />
          </span>
          <div className="flex-1">
            <p className="font-semibold">{t('waitingTitle', { id: waitingOrder.id })}</p>
            <p className="text-sm text-text-muted">{t('waitingText')}</p>
          </div>
          <Button asChild className="self-start sm:self-center">
            <Link href={routes.order(waitingOrder.id)}>{t('viewOrder')}</Link>
          </Button>
        </section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_23.75rem] lg:gap-6">
        <Panel title={t('yourCourse')} className="lg:col-start-1">
          <CourseBrief courseId={courseId} />
        </Panel>

        {waitingOrder ? null : (
          <Panel title={t('promoLabel')} icon={TicketPercent} className="lg:col-start-1">
            <form onSubmit={applyCode} className="flex flex-col gap-2" noValidate>
              <Label htmlFor="promo-code" className="sr-only">
                {t('promoLabel')}
              </Label>
              <div className="flex gap-2">
                <Input
                  id="promo-code"
                  value={codeInput}
                  onChange={(event) => {
                    setCodeInput(event.target.value);
                  }}
                  autoComplete="off"
                  autoCapitalize="characters"
                  maxLength={40}
                  className="font-medium tracking-[0.04em] uppercase"
                  aria-invalid={promoError !== null}
                  aria-describedby={promoError ? 'promo-code-error' : undefined}
                />
                <Button type="submit" variant="outline" loading={applyPromo.isPending}>
                  {t('apply')}
                </Button>
              </div>
              {promoError ? (
                <FieldMessage id="promo-code-error" tone="error">
                  {promoError}
                </FieldMessage>
              ) : applied ? (
                <FieldMessage className="inline-flex items-center gap-1.5 font-medium text-success">
                  <Check aria-hidden="true" className="size-4" strokeWidth={2.4} />
                  {t('promoSaved', {
                    code: applied.quote.promoCode ?? applied.code,
                    amount: money(applied.quote.promoDiscount, applied.quote.currency),
                  })}
                </FieldMessage>
              ) : null}
            </form>
          </Panel>
        )}

        <aside className="flex flex-col gap-3 self-start rounded-card border border-border bg-surface p-4 shadow-raised md:p-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <h2 className="text-base font-semibold">{t('summaryTitle')}</h2>
          {shown ? <OrderSummary order={shown} /> : <Skeleton className="h-32 w-full" />}
          {shown && saved > 0 ? (
            <span className="self-start rounded-full bg-success-soft px-2.5 py-0.5 text-[0.8125rem] font-semibold text-success">
              {t('youSave', { amount: money(saved, shown.currency) })}
            </span>
          ) : null}

          {waitingOrder ? null : (
            <>
              <Button
                size="lg"
                fullWidth
                className="mt-2"
                loading={place.isPending || join.isPending}
                disabled={!shown || applyPromo.isPending || myOrders.isPending}
                onClick={() => {
                  place.mutate();
                }}
              >
                <ShoppingCart aria-hidden="true" className="size-5" />
                {shown?.total === 0 ? t('getFree') : t('placeOrder')}
              </Button>
              <p className="text-center text-sm text-text-muted">
                {shown?.total === 0 ? t('freeNote') : t('payNote')}
              </p>
            </>
          )}
          <ul className="mt-1 flex flex-col gap-2 border-t border-border pt-3.5 text-[0.8125rem] text-text-muted">
            <li className="flex items-center gap-2">
              <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
              {t('assureCharge')}
            </li>
            <li className="flex items-center gap-2">
              <Clock aria-hidden="true" className="size-4 shrink-0" />
              {t('assureCancel')}
            </li>
            <li className="flex items-center gap-2">
              <Mail aria-hidden="true" className="size-4 shrink-0" />
              <span>{t('assureHelp', { email: brand.supportEmail })}</span>
            </li>
          </ul>
        </aside>

        {shown?.total === 0 ? null : (
          <Panel title={t('howTitle')} className="lg:col-start-1">
            <HowToPay layout="row" />
            <p className="mt-4 border-t border-border pt-3.5 text-[0.8125rem] text-text-muted">
              {t('cardSoon')}
            </p>
          </Panel>
        )}
      </div>
    </div>
  );
}
