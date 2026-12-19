import type { QueryParams } from '../core/request';

/** Search, filter and sort of the public course list. */
export type CourseSearch = QueryParams<'/api/v1/public/courses', 'get'>;

/** Where a quote is shown. */
export type QuotePlacement = NonNullable<QueryParams<'/api/v1/public/quotes', 'get'>['placement']>;
