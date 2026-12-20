import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type {
  ComingSoonItemDto,
  CourseDetailDto,
  DistrictDto,
  PlaybackDto,
  PublicCoursePricingDto,
  QuoteDto,
  SchoolDto,
  SubjectDto,
  TutorPublicProfileDto,
} from './catalog.dto';
import type { CourseSearch, QuotePlacement } from './catalog.types';

/**
 * The public catalogue (/api/v1/public/*). No 'use client' here: server
 * pages call it too, with the server client (`createServerApiClient`).
 * Components use `useCatalogApi()` from catalog.queries.ts.
 */
export function createCatalogApi(api: ApiClient) {
  return {
    async subjects(): Promise<SubjectDto[]> {
      return unwrap(await api.GET('/api/v1/public/subjects'));
    },

    /** S-CAT-01..04: published courses, searched, filtered and sorted. */
    async courses(query: CourseSearch = {}) {
      return unwrap(await api.GET('/api/v1/public/courses', { params: { query } }));
    },

    /** S-CRS-01: by slug or id. Signed in, it also tells whether the student is enrolled. */
    async course(courseRef: string): Promise<CourseDetailDto> {
      return unwrap(
        await api.GET('/api/v1/public/courses/{courseRef}', { params: { path: { courseRef } } }),
      );
    },

    /** S-CRS-05: visible reviews, newest first. */
    async reviews(courseId: string | number, page: number, pageSize: number) {
      return unwrap(
        await api.GET('/api/v1/public/courses/{courseId}/reviews', {
          params: { path: { courseId: toId(courseId) }, query: { page, pageSize } },
        }),
      );
    },

    /** A free preview lesson's video (signed URLs: never cache). */
    async lessonPreview(lessonId: string | number): Promise<PlaybackDto> {
      return unwrap(
        await api.GET('/api/v1/public/lessons/{lessonId}/preview-playback', {
          params: { path: { lessonId: toId(lessonId) } },
        }),
      );
    },

    /** T-PRO-04: an approved tutor's public page. */
    async tutor(tutorId: string | number): Promise<TutorPublicProfileDto> {
      return unwrap(
        await api.GET('/api/v1/public/tutors/{tutorId}', {
          params: { path: { tutorId: toId(tutorId) } },
        }),
      );
    },

    /** S-CAT-05: courses and subjects the team has announced. */
    /** Price of a published course now, with the running sale. */
    async pricing(courseId: string | number): Promise<PublicCoursePricingDto> {
      return unwrap(
        await api.GET('/api/v1/public/courses/{courseId}/pricing', {
          params: { path: { courseId: toId(courseId) } },
        }),
      );
    },

    async comingSoon(): Promise<ComingSoonItemDto[]> {
      return unwrap(await api.GET('/api/v1/public/coming-soon'));
    },

    /** S-CAT-06: motivational quotes for the home page or empty lists. */
    async quotes(placement: QuotePlacement = 'home'): Promise<QuoteDto[]> {
      return unwrap(await api.GET('/api/v1/public/quotes', { params: { query: { placement } } }));
    },

    async districts(): Promise<DistrictDto[]> {
      return unwrap(await api.GET('/api/v1/public/districts'));
    },

    /** Schools of a district whose name contains `q`. */
    async schools(districtId: number, q: string): Promise<SchoolDto[]> {
      return unwrap(
        await api.GET('/api/v1/public/schools', { params: { query: { districtId, q } } }),
      );
    },
  };
}

export type CatalogApi = ReturnType<typeof createCatalogApi>;
