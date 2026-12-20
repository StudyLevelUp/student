'use client';

import { isApiError } from '@/api/core';
import { queryKeys } from '@/api/query-keys';
import { useAuth } from '@/api/auth';
import { useOrdersApi, type OrderQuoteDto } from '@/api/orders';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { FieldMessage, Input, Label } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ShoppingCart, TicketPercent } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type SyntheticEvent } from 'react';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { OrderSummary } from './order-summary';

/**
 * Checkout for one paid course: the price with any sale, an optional promo
 * code, then the order. A total of 0 enrols at once; otherwise the order
 * page shows that it waits for payment.
 */
export function Checkout({ courseId }: { courseId: string }) {
  const t = useTranslations('checkout');
  const tc = useTranslations('common');
  const orders = useOrdersApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const { user } = useAuth();
  const [codeInput, setCodeInput] = useState('');
  const [promoError, setPromoError] = useState<string | null>(null);
  /** The promo code the API accepted, with the price it gives. */
  const [applied, setApplied] = useState<{ code: string; quote: OrderQuoteDto } | null>(null);

  const quote = useQuery({
    queryKey: ['order-quote', courseId],
    queryFn: () => orders.quote({ courseIds: [courseId] }),
    retry: false,
  });
  const shown = applied?.quote ?? quote.data;
  const promoCode = applied?.code;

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
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.orders(user?.id ?? null) }),
        queryClient.invalidateQueries({ queryKey: ['course'] }),
        queryClient.invalidateQueries({ queryKey: ['my-courses'] }),
        queryClient.invalidateQueries({ queryKey: ['continue-learning'] }),
      ]);
      if (order.status === 'PAID') {
        toast.success(t('enrolledToast'));
        router.replace(routes.learn(courseId));
      } else {
        router.replace(routes.order(order.id));
      }
    },
    onError: (error) => {
      // Owned already (another tab, or an earlier order): go and learn.
      if (
        isApiError(error, 'COURSE_ALREADY_OWNED') ||
        isApiError(error, 'ENROLMENT_ALREADY_EXISTS')
      ) {
        router.replace(routes.learn(courseId));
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

  if (quote.isError) {
    // A free course has nothing to buy: enrol from the course page instead.
    if (
      isApiError(quote.error, 'COURSE_IS_FREE') ||
      isApiError(quote.error, 'COURSE_ALREADY_OWNED')
    ) {
      return (
        <ErrorState
          title={isApiError(quote.error, 'COURSE_IS_FREE') ? t('courseIsFree') : t('alreadyOwned')}
          action={
            <Button asChild>
              <Link href={routes.learn(courseId)}>{t('goToCourse')}</Link>
            </Button>
          }
        />
      );
    }
    return (
      <ErrorState
        title={errorMessage(quote.error)}
        action={<Button onClick={() => void quote.refetch()}>{tc('retry')}</Button>}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Button
        variant="ghost"
        size="sm"
        className="self-start"
        onClick={() => {
          router.back();
        }}
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {tc('back')}
      </Button>
      <h1 className="text-2xl font-bold md:text-3xl">{t('title')}</h1>

      <section className="flex flex-col gap-5 rounded-card border border-border bg-surface p-5 shadow-soft">
        {shown ? <OrderSummary order={shown} /> : <Skeleton className="h-32 w-full" />}

        <form onSubmit={applyCode} className="flex flex-col gap-2" noValidate>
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
              aria-invalid={promoError !== null}
              aria-describedby={promoError ? 'promo-code-error' : undefined}
            />
            <Button type="submit" variant="outline" loading={applyPromo.isPending}>
              <TicketPercent aria-hidden="true" className="size-4" />
              {t('apply')}
            </Button>
          </div>
          {promoError ? (
            <FieldMessage id="promo-code-error" tone="error">
              {promoError}
            </FieldMessage>
          ) : applied ? (
            <FieldMessage className="text-success">
              {t('promoApplied', { code: applied.quote.promoCode ?? applied.code })}
            </FieldMessage>
          ) : null}
        </form>

        <Button
          size="lg"
          fullWidth
          loading={place.isPending}
          disabled={!shown || applyPromo.isPending}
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
      </section>
    </div>
  );
}
