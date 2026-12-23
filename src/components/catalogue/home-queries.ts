'use client';

import { useAuth } from '@/api/auth';
import { useEnrolmentsApi, type MyCourseDto } from '@/api/enrolments';
import { queryKeys } from '@/api/query-keys';
import { useQuery } from '@tanstack/react-query';

/** Most recently studied first; never-opened courses by enrolment date. */
export function byRecentActivity(a: MyCourseDto, b: MyCourseDto): number {
  const time = (item: MyCourseDto) => Date.parse(item.lastActivityAt ?? item.enrolledAt);
  return time(b) - time(a);
}

/** The student's courses, shared with My Courses through the same cache key. */
export function useMyCourses() {
  const enrolments = useEnrolmentsApi();
  const { status, user } = useAuth();
  return useQuery({
    queryKey: queryKeys.myCourses(user?.id ?? ''),
    queryFn: async () => (await enrolments.myCourses()).items.toSorted(byRecentActivity),
    enabled: status === 'authenticated' && user !== null,
  });
}

export function useContinueLearning() {
  const enrolments = useEnrolmentsApi();
  const { status, user } = useAuth();
  return useQuery({
    queryKey: queryKeys.continueLearning(user?.id ?? ''),
    queryFn: () => enrolments.continueLearning(),
    enabled: status === 'authenticated' && user !== null,
  });
}

export function useStudyStreak() {
  const enrolments = useEnrolmentsApi();
  const { status, user } = useAuth();
  return useQuery({
    queryKey: queryKeys.studyStreak(user?.id ?? ''),
    queryFn: () => enrolments.studyStreak(),
    enabled: status === 'authenticated' && user !== null,
  });
}
