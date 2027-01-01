import type { paths } from './generated/schema';

/** IDs are strings in every DTO but integers in the API's paths. */
export function toId(id: string | number): number {
  return Number(id);
}

type Method = 'get' | 'put' | 'post' | 'patch' | 'delete';

/** The query-string parameters of an endpoint, e.g. QueryParams<'/api/v1/tutor/courses/{courseId}/reviews', 'get'>. */
export type QueryParams<P extends keyof paths, M extends Method> = paths[P][M] extends {
  parameters: { query?: infer Q };
}
  ? NonNullable<Q>
  : never;

/** The JSON body of an endpoint's success answer. */
export type JsonResponse<
  P extends keyof paths,
  M extends Method,
  Status extends number = 200,
> = paths[P][M] extends {
  responses: Record<Status, { content: { 'application/json': infer R } }>;
}
  ? R
  : never;

/** The JSON request body of an endpoint. */
export type JsonBody<P extends keyof paths, M extends Method> = paths[P][M] extends {
  requestBody?: { content: { 'application/json': infer B } };
}
  ? B
  : never;

/** The form fields of a multipart endpoint, without the file (sent separately). */
export type MultipartFields<P extends keyof paths, M extends Method> = paths[P][M] extends {
  requestBody?: { content: { 'multipart/form-data': infer B } };
}
  ? Omit<B, 'file'>
  : never;
