'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type {
  CourseOutlineDto,
  CourseProgressDto,
  EnrolmentDto,
  StudyStreakDto,
  WeakAreasDto,
} from './enrolments.dto';

/** The student's courses (S-ENR-*, S-DASH-*). */
export function createEnrolmentsApi(api: ApiClient) {
  const course = (courseId: string | number) => ({
    params: { path: { courseId: toId(courseId) } },
  });
  return {
    /** S-ENR-01: free courses only; a paid course is bought with an order. */
    async enrol(courseId: string | number): Promise<EnrolmentDto> {
      return unwrap(
        await api.POST('/api/v1/student/courses/{courseId}/enrolment', course(courseId)),
      );
    },

    /** S-ENR-03: leave a course; progress is kept for a re-enrol. */
    async unenrol(courseId: string | number) {
      return unwrap(
        await api.DELETE('/api/v1/student/courses/{courseId}/enrolment', course(courseId)),
      );
    },

    /** S-DASH-01: enrolled courses with progress. */
    async myCourses(pageSize = 100) {
      return unwrap(await api.GET('/api/v1/student/courses', { params: { query: { pageSize } } }));
    },

    /** The lesson to resume, or null. */
    async continueLearning() {
      return unwrap(await api.GET('/api/v1/student/continue-learning')).item;
    },

    /** The course's units, lessons and quizzes with this student's progress. */
    async outline(courseId: string | number): Promise<CourseOutlineDto> {
      return unwrap(await api.GET('/api/v1/student/courses/{courseId}/outline', course(courseId)));
    },

    /** S-DASH-02..04: progress per unit and quiz results. */
    async progress(courseId: string | number): Promise<CourseProgressDto> {
      return unwrap(await api.GET('/api/v1/student/courses/{courseId}/progress', course(courseId)));
    },

    /** S-DASH-05: days in a row studied, and study time per day (Sri Lanka dates). */
    async studyStreak(): Promise<StudyStreakDto> {
      return unwrap(await api.GET('/api/v1/student/study-streak'));
    },

    /** S-QZ-11: lessons to revisit, from quiz answers. */
    async weakAreas(courseId: string | number): Promise<WeakAreasDto> {
      return unwrap(
        await api.GET('/api/v1/student/courses/{courseId}/weak-areas', course(courseId)),
      );
    },
  };
}

export type EnrolmentsApi = ReturnType<typeof createEnrolmentsApi>;

export function useEnrolmentsApi(): EnrolmentsApi {
  const api = useApi();
  return useMemo(() => createEnrolmentsApi(api), [api]);
}
