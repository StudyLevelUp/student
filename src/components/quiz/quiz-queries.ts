'use client';

import { useAuth } from '@/api/auth';
import { isApiError } from '@/api/core';
import { useRouter } from '@/i18n/navigation';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useQuizzesApi } from '@/api/quizzes';
import { byRecentActivity } from '@/components/catalogue/home-queries';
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

/**
 * The course a quiz belongs to: undefined while looking, null when not found.
 * The API names the course only for quizzes of the course itself, so for a
 * lesson's quiz this looks through the student's courses, latest studied first.
 */
export function useQuizCourseId(quizId: string | undefined): string | null | undefined {
  const { user } = useAuth();
  const enrolments = useEnrolmentsApi();
  const queryClient = useQueryClient();
  const overview = useQuizOverview(quizId);
  const search = useQuery({
    queryKey: queryKeys.quizCourse(user?.id ?? '', quizId ?? ''),
    queryFn: async () => {
      const courses = await queryClient.query({
        queryKey: queryKeys.myCourses(user?.id ?? ''),
        queryFn: async () => (await enrolments.myCourses()).items.toSorted(byRecentActivity),
        staleTime: 60_000,
      });
      for (const { course } of courses) {
        const outline = await queryClient
          .query({
            queryKey: queryKeys.outline(course.id),
            queryFn: () => enrolments.outline(course.id),
            staleTime: 60_000,
          })
          .catch(() => null);
        if (outline?.quizzes.some((quiz) => quiz.quizId === quizId)) return course.id;
      }
      return null;
    },
    enabled: user !== null && overview.data !== undefined && !overview.data.courseId,
    staleTime: Infinity,
    retry: noRetryOnApiError,
  });
  if (overview.data?.courseId) return overview.data.courseId;
  if (overview.isError || search.isError) return null;
  return search.data;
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
