'use client';

import { isApiError } from '@/api/core';
import { useRouter } from '@/i18n/navigation';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useQuizzesApi } from '@/api/quizzes';
import { useEnrolmentsApi } from '@/api/enrolments';

/** Don't retry answers the API has already given (404, 403, 409). */
export const noRetryOnApiError = (count: number, error: unknown) => !isApiError(error) && count < 2;

export function useQuizOverview(quizId: string | undefined) {
  const quizzes = useQuizzesApi();
  return useQuery({
    queryKey: queryKeys.quiz(quizId ?? ''),
    queryFn: () => quizzes.overview(quizId ?? ''),
    enabled: quizId !== undefined,
    retry: noRetryOnApiError,
  });
}

export function useQuizAttempts(quizId: string) {
  const quizzes = useQuizzesApi();
  return useQuery({
    queryKey: queryKeys.quizAttempts(quizId),
    queryFn: () => quizzes.attempts(quizId),
    enabled: quizId !== '',
    retry: noRetryOnApiError,
  });
}

/** Results and answers of a submitted attempt (also the result screen's data). */
export function useAttemptReview(attemptId: string) {
  const quizzes = useQuizzesApi();
  return useQuery({
    queryKey: queryKeys.attemptReview(attemptId),
    queryFn: () => quizzes.review(attemptId),
    // Signed image URLs inside; the result itself never changes.
    staleTime: 4 * 60_000,
    retry: noRetryOnApiError,
  });
}

/** Starts a new attempt, or resumes the open one, then opens it. */
export function useStartAttempt(quizId: string) {
  const quizzes = useQuizzesApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  return useMutation({
    mutationFn: () => quizzes.start(quizId),
    onSuccess: (attempt) => {
      queryClient.setQueryData(queryKeys.attempt(attempt.id), attempt);
      void queryClient.invalidateQueries({ queryKey: queryKeys.quiz(quizId) });
      router.push(routes.attempt(attempt.id));
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });
}

/** The course outline (shared with the lesson page), for the course title. */
export function useCourseOutline(courseId: string | null | undefined) {
  const enrolments = useEnrolmentsApi();
  return useQuery({
    queryKey: queryKeys.outline(courseId ?? ''),
    queryFn: () => enrolments.outline(courseId ?? ''),
    enabled: Boolean(courseId),
    retry: noRetryOnApiError,
  });
}
