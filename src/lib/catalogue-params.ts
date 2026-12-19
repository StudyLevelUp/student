import type { CourseSort } from './server-api';

export interface CatalogueParams {
  q?: string;
  subjectId?: number;
  sort: CourseSort;
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Reads ?q=&subject=&sort=&page= leniently: bad values fall back to defaults. */
export function parseCatalogueParams(raw: RawParams): CatalogueParams {
  const q = first(raw.q)?.trim().slice(0, 100);
  const subject = Number(first(raw.subject));
  const page = Number(first(raw.page));
  return {
    q: q === undefined || q === '' ? undefined : q,
    subjectId: Number.isInteger(subject) && subject > 0 && subject < 32_768 ? subject : undefined,
    sort: first(raw.sort) === 'rating' ? 'rating' : 'newest',
    page: Number.isInteger(page) && page > 1 && page <= 10_000 ? page : 1,
  };
}

/** The URL for a catalogue view; defaults are left out to keep links clean. */
export function catalogueHref(pathname: string, params: Partial<CatalogueParams>): string {
  const search = new URLSearchParams();
  if (params.q) search.set('q', params.q);
  if (params.subjectId) search.set('subject', String(params.subjectId));
  if (params.sort && params.sort !== 'newest') search.set('sort', params.sort);
  if (params.page && params.page > 1) search.set('page', String(params.page));
  const query = search.toString();
  return query ? `${pathname}?${query}` : pathname;
}
