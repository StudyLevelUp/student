'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type { AttemptDto, AttemptReviewDto, QuizOverviewDto } from './quizzes.dto';

/** Quizzes and attempts (S-QZ-*). */
export function createQuizzesApi(api: ApiClient) {
  const quiz = (quizId: string | number) => ({ params: { path: { quizId: toId(quizId) } } });
  const attempt = (attemptId: string | number) => ({
    params: { path: { attemptId: toId(attemptId) } },
  });
  return {
    async overview(quizId: string | number): Promise<QuizOverviewDto> {
      return unwrap(await api.GET('/api/v1/student/quizzes/{quizId}', quiz(quizId)));
    },

    async attempts(quizId: string | number) {
      return unwrap(await api.GET('/api/v1/student/quizzes/{quizId}/attempts', quiz(quizId)));
    },

    /** Starts a new attempt, or returns the open one. */
    async start(quizId: string | number): Promise<AttemptDto> {
      return unwrap(await api.POST('/api/v1/student/quizzes/{quizId}/attempts', quiz(quizId)));
    },

    async attempt(attemptId: string | number): Promise<AttemptDto> {
      return unwrap(await api.GET('/api/v1/student/attempts/{attemptId}', attempt(attemptId)));
    },

    async saveAnswer(
      attemptId: string | number,
      questionId: string | number,
      optionId: string | null,
    ) {
      return unwrap(
        await api.PUT('/api/v1/student/attempts/{attemptId}/answers/{questionId}', {
          params: { path: { attemptId: toId(attemptId), questionId: toId(questionId) } },
          body: { selectedOptionId: optionId },
        }),
      );
    },

    async submit(attemptId: string | number) {
      return unwrap(
        await api.POST('/api/v1/student/attempts/{attemptId}/submit', attempt(attemptId)),
      );
    },

    /** Results and answers of a submitted attempt. */
    async review(attemptId: string | number): Promise<AttemptReviewDto> {
      return unwrap(
        await api.GET('/api/v1/student/attempts/{attemptId}/review', attempt(attemptId)),
      );
    },
  };
}

export type QuizzesApi = ReturnType<typeof createQuizzesApi>;

export function useQuizzesApi(): QuizzesApi {
  const api = useApi();
  return useMemo(() => createQuizzesApi(api), [api]);
}
