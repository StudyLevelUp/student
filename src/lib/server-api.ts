import 'server-only';
import { cache } from 'react';
import { createCatalogApi } from '@/api/catalog/catalog.api';
import type {
  CourseCardDto,
  CourseDetailDto,
  PublicCoursePricingDto,
  TutorPublicProfileDto,
} from '@/api/catalog/catalog.dto';
import { ApiError } from '@/api/core/errors';
import { createServerApiClient } from '@/api/core/server';
import { env } from '@/env';

/**
 * Anonymous API access for server-rendered public pages, through the same
 * catalog calls the browser uses. Answers are cached for 60 seconds:
 * thumbnails and photos in them are signed URLs that live 5 minutes.
 * API_INTERNAL_URL lets the server reach the API on a private address in
 * production; it defaults to the public URL.
 */
const catalog = createCatalogApi(
  createServerApiClient({
    apiUrl: process.env.API_INTERNAL_URL ?? env.NEXT_PUBLIC_API_URL,
    revalidate: 60,
  }),
);

export const PAGE_SIZE = 12;

export type CourseSort = 'newest' | 'rating';
export type CourseMedium = CourseCardDto['medium'];

/** Null for a page that does not exist (404) or a malformed reference (400). */
async function orNull<T>(read: Promise<T>): Promise<T | null> {
  try {
    return await read;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}

export const getCourses = cache(
  async (query: {
    page: number;
    q?: string;
    subjectId?: number;
    examYear?: number;
    medium?: CourseMedium;
    sort: CourseSort;
  }) => catalog.courses({ ...query, pageSize: PAGE_SIZE }),
);

/** The public course page, or null when it does not exist or is not published. */
export const getCourse = cache((courseRef: string): Promise<CourseDetailDto | null> =>
  orNull(catalog.course(courseRef)),
);

/** The course's price now, or null when it cannot be read (the page then checks again in the browser). */
export const getPricing = cache(async (courseId: string): Promise<PublicCoursePricingDto | null> =>
  catalog.pricing(courseId).catch(() => null),
);

export const getReviews = cache((courseId: number) => catalog.reviews(courseId, 1, 5));
/** More reviews to choose the front page's few from. */
export const getRecentReviews = cache((courseId: number) => catalog.reviews(courseId, 1, 20));

export const getTutor = cache((tutorId: number): Promise<TutorPublicProfileDto | null> =>
  orNull(catalog.tutor(tutorId)),
);

export const getSubjects = cache(() => catalog.subjects());

export const getQuotes = cache((placement: 'home' | 'empty_state' = 'home') =>
  catalog.quotes(placement),
);

export const getComingSoon = cache(() => catalog.comingSoon());

/** Positive integer id from a route segment, or null. */
export function parseId(value: string): number | null {
  return /^[1-9]\d{0,14}$/.test(value) ? Number(value) : null;
}
