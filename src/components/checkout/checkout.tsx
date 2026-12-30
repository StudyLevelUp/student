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
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { ActionBanner } from '@/components/common/section';
import { CourseBrief, HowToPay } from './order-parts';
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

  return (
    <>
      <header className="flex flex-col gap-1">
        <button
          type="button"
          className="-my-2 inline-flex min-h-11 items-center self-start text-sm text-text-muted underline underline-offset-4 hover:text-text"
          onClick={() => {
            router.back();
          }}
        >
          {t('backToCourse')}
        </button>
        <h1 className="text-[1.625rem] leading-tight font-semibold tracking-[-0.025em] md:text-[1.875rem]">
          {t('title')}
        </h1>
      </header>

      {waitingOrder ? (
        <ActionBanner
          title={t('waitingTitle', { id: waitingOrder.id })}
          text={t('waitingText')}
          action={
            <Button asChild>
              <Link href={routes.order(waitingOrder.id)}>{t('viewOrder')}</Link>
            </Button>
          }
        />
      ) : null}

      <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_21.25rem] lg:grid-rows-[auto_1fr]">
        <CourseBrief courseId={courseId} />

        <section
          aria-labelledby="summary-title"
          className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 md:p-6 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <h2 id="summary-title" className="text-[1.0625rem] font-semibold">
            {t('summaryTitle')}
          </h2>
          {waitingOrder ? null : (
            <form
              onSubmit={applyCode}
              className="flex flex-col gap-1.5 border-b border-border pb-4"
              noValidate
            >
              <Label htmlFor="promo-code">{t('promoLabel')}</Label>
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
                  className="min-w-0 font-mono uppercase"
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
                <p role="status" className="flex items-center gap-2 text-sm text-success">
                  <Check aria-hidden="true" className="size-4" strokeWidth={2.4} />
                  {t('promoApplied', { code: applied.quote.promoCode ?? applied.code })}
                </p>
              ) : null}
            </form>
          )}
          {shown ? <OrderSummary order={shown} large /> : <Skeleton className="h-32 w-full" />}

          {waitingOrder ? null : (
            <>
              <Button
                size="lg"
                variant="highlight"
                fullWidth
                loading={place.isPending || join.isPending}
                disabled={!shown || applyPromo.isPending || myOrders.isPending}
                onClick={() => {
                  place.mutate();
                }}
              >
                {shown?.total === 0 ? t('getFree') : t('placeOrder')}
              </Button>
              <p className="text-sm text-text-muted">
                {shown?.total === 0 ? t('freeNote') : t('payNote')}
              </p>
            </>
          )}
        </section>

        {shown?.total === 0 ? null : <HowToPay title={t('howTitle')} />}
      </div>
    </>
  );
}
