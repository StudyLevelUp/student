import 'server-only';
import createClient from 'openapi-fetch';
import type { ApiClient } from './http-client';
import { NetworkError } from './errors';
import type { paths } from './generated/schema';

/** Next.js extends fetch with a `next` option for its data cache. */
type NextFetchInit = RequestInit & { next?: { revalidate?: number | false; tags?: string[] } };

/**
 * Anonymous client for server components (public catalogue, course and tutor
 * pages). Responses go through the Next.js data cache for `revalidate`
 * seconds. Keep that well under the API's signed-URL lifetime
 * (SIGNED_URL_TTL_FILE_SECONDS, 5 minutes), because thumbnails and photos in
 * the answers are signed URLs.
 */
export function createServerApiClient({
  apiUrl,
  revalidate,
}: {
  apiUrl: string;
  revalidate: number;
}): ApiClient {
  return createClient<paths>({
    baseUrl: apiUrl,
    fetch: async (request: Request) => {
      const init: NextFetchInit = { next: { revalidate } };
      try {
        return await fetch(request, init);
      } catch (error) {
        throw new NetworkError(error);
      }
    },
  });
}
