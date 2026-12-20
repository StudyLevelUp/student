'use client';

import { useAuth } from '@/api/auth';
import type { CourseDetailDto, PublicCoursePricingDto } from '@/api/catalog';
import { isApiError } from '@/api/core';
import { usePathname, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/ui/components/dialog';
import { TrophyIllustration } from '@/ui/components/illustrations';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { queryKeys } from '@/api/query-keys';
import { loginHref } from '@/shared/lib/return-to';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useCatalogApi } from '@/api/catalog';
import { useEnrolmentsApi } from '@/api/enrolments';
import { useOrdersApi } from '@/api/orders';

/** `?enrol=1` on the course page: enrol right after logging in (S-ENR-01). */
export const ENROL_PARAM = 'enrol';

interface EnrolmentState {
  courseId: string;
  /** Still finding out (session restore or the signed-in course request). */
  checking: boolean;
  isEnrolled: boolean;
  /** Outline with lock state for this student (visitors: the server copy). */
  outline: CourseDetailDto['outline'];
  enrolling: boolean;
  /** Price now; null while unknown (the course is then treated as free). */
  pricing: PublicCoursePricingDto | null;
  /** A paid course: bought through checkout, not enrolled for free. */
  isPaid: boolean;
  /**
   * A paid course the student owns but left (bought it, or joined while it was
   * free): they rejoin for free instead of buying it again.
   */
  canRejoin: boolean;
  /**
   * Enrols a signed-in student in a free course, sends them to checkout for a
   * paid one, or sends a visitor to log in and come back.
   */
  enrol: () => void;
}

const EnrolmentContext = createContext<EnrolmentState | null>(null);

export function useEnrolment(): EnrolmentState {
  const value = use(EnrolmentContext);
  if (!value) throw new Error('useEnrolment must be used inside <EnrolmentProvider>');
  return value;
}

/**
 * Enrolment state of one course page. The page is server-rendered for
 * visitors; for a signed-in student the course is fetched again with the
 * access token to learn `isEnrolled` and the unlocked outline.
 */
export function EnrolmentProvider({
  course,
  initialPricing = null,
  children,
}: {
  course: CourseDetailDto;
  /** The server's copy of the price, refreshed here so a new price shows at once. */
  initialPricing?: PublicCoursePricingDto | null;
  children: ReactNode;
}) {
  const t = useTranslations('course');
  const catalog = useCatalogApi();
  const enrolments = useEnrolmentsApi();
  const orders = useOrdersApi();
  const { status, user } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const errorMessage = useErrorMessage();
  const [successOpen, setSuccessOpen] = useState(false);
  const autoEnrolDone = useRef(false);

  const signedIn = status === 'authenticated' && user !== null;
  const viewerKey = queryKeys.course(course.slug, user?.id ?? null);
  const viewer = useQuery({
    queryKey: viewerKey,
    queryFn: () => catalog.course(course.slug),
    enabled: signedIn,
  });

  const pricingQuery = useQuery({
    queryKey: queryKeys.pricing(course.id),
    queryFn: () => catalog.pricing(course.id),
    ...(initialPricing ? { initialData: initialPricing } : {}),
  });
  const pricing = pricingQuery.data ?? null;
  const isPaid = pricing !== null && !pricing.isFree;
  const checkoutHref = routes.checkout(course.id);

  const isEnrolled = viewer.data?.isEnrolled ?? false;
  const checking = status === 'restoring' || (signedIn && viewer.isPending);

  // The API counts a course as owned once the student had it; a quote says so.
  const ownership = useQuery({
    queryKey: ['course-ownership', course.id, user?.id ?? null],
    queryFn: async () => {
      try {
        await orders.quote({ courseIds: [course.id] });
        return 'buy' as const;
      } catch (error) {
        if (isApiError(error, 'COURSE_ALREADY_OWNED')) return 'owned' as const;
        return 'buy' as const;
      }
    },
    enabled: signedIn && isPaid && !checking && !isEnrolled,
  });
  const canRejoin = isPaid && !isEnrolled && ownership.data === 'owned';
  /** Still finding out what the button should do. */
  const deciding = checking || (signedIn && isPaid && !isEnrolled && ownership.isPending);

  const mutation = useMutation({
    mutationFn: () => enrolments.enrol(course.id),
    onSuccess: () => {
      setSuccessOpen(true);
    },
    onError: (error) => {
      // Enrolled already (another tab or device): just show the enrolled state.
      if (isApiError(error, 'ENROLMENT_ALREADY_EXISTS')) return;
      // The tutor set a price since the page loaded: buy it instead.
      if (isApiError(error, 'COURSE_REQUIRES_PURCHASE')) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.pricing(course.id) });
        router.push(checkoutHref);
        return;
      }
      toast.error(errorMessage(error));
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: viewerKey }),
        queryClient.invalidateQueries({ queryKey: ['continue-learning'] }),
        queryClient.invalidateQueries({ queryKey: ['my-courses'] }),
      ]);
    },
  });

  // Back from login with ?enrol=1: enrol once, then drop the parameter.
  useEffect(() => {
    if (autoEnrolDone.current || deciding) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get(ENROL_PARAM) !== '1') return;
    if (!signedIn) return;
    autoEnrolDone.current = true;
    if (!isEnrolled && isPaid && !canRejoin) {
      router.replace(checkoutHref);
      return;
    }
    if (!isEnrolled) mutation.mutate();
    params.delete(ENROL_PARAM);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [deciding, signedIn, isEnrolled, isPaid, canRejoin, checkoutHref, mutation, router, pathname]);

  const enrol = () => {
    if (isPaid && !canRejoin) {
      router.push(signedIn ? checkoutHref : loginHref(checkoutHref));
      return;
    }
    if (!signedIn) {
      router.push(loginHref(`${pathname}?${ENROL_PARAM}=1`));
      return;
    }
    mutation.mutate();
  };

  const value: EnrolmentState = {
    courseId: course.id,
    checking: deciding,
    isEnrolled,
    outline: viewer.data?.outline ?? course.outline,
    enrolling: mutation.isPending,
    pricing,
    isPaid,
    canRejoin,
    enrol,
  };

  return (
    <EnrolmentContext value={value}>
      {children}
      <Dialog open={successOpen} onOpenChange={setSuccessOpen}>
        <DialogContent className="text-center" aria-describedby="enrol-success-text">
          <TrophyIllustration className="mx-auto h-32 animate-check-pop" />
          <DialogTitle className="mt-2">{t('successTitle')}</DialogTitle>
          <DialogDescription id="enrol-success-text" className="mt-2">
            {t('successText', { title: course.title })}
          </DialogDescription>
          <DialogFooter className="sm:justify-center">
            <Button
              onClick={() => {
                setSuccessOpen(false);
                router.push(routes.learn(course.id));
              }}
              fullWidth="mobile"
            >
              {t('startLearning')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </EnrolmentContext>
  );
}
