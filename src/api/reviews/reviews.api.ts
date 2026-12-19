'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type {
  CreateReviewDto,
  MyReviewDto,
  MyReviewStateDto,
  UpdateReviewDto,
} from './reviews.dto';

/** Write, edit or delete my review of a course (S-RAT-01..03). */
export function createReviewsApi(api: ApiClient) {
  const course = (courseId: string | number) => ({
    params: { path: { courseId: toId(courseId) } },
  });
  return {
    /** My review, and whether I may write one now. */
    async mine(courseId: string | number): Promise<MyReviewStateDto> {
      return unwrap(await api.GET('/api/v1/student/courses/{courseId}/review', course(courseId)));
    },

    async create(courseId: string | number, body: CreateReviewDto): Promise<MyReviewDto> {
      return unwrap(
        await api.POST('/api/v1/student/courses/{courseId}/review', { ...course(courseId), body }),
      );
    },

    async update(courseId: string | number, body: UpdateReviewDto): Promise<MyReviewDto> {
      return unwrap(
        await api.PATCH('/api/v1/student/courses/{courseId}/review', { ...course(courseId), body }),
      );
    },

    async remove(courseId: string | number): Promise<void> {
      unwrap(await api.DELETE('/api/v1/student/courses/{courseId}/review', course(courseId)));
    },
  };
}

export type ReviewsApi = ReturnType<typeof createReviewsApi>;

export function useReviewsApi(): ReviewsApi {
  const api = useApi();
  return useMemo(() => createReviewsApi(api), [api]);
}
