# API layer

Every call the Student App makes to the NestJS API lives in this folder.
Components never call the HTTP client directly: they use the hooks and
functions exported by one area folder (`@/api/courses`, `@/api/quizzes`, ...).

```
src/api/
├── core/                 HTTP plumbing shared by every area
│   ├── generated/schema.ts   types generated from openapi/openapi.json (do not edit)
│   ├── http-client.ts        openapi-fetch client: bearer token, refresh-and-retry, unwrap()
│   ├── session.ts            access token in memory, refresh cookie, single-flight refresh
│   ├── errors.ts             ApiError (with the API's error code), NetworkError
│   ├── api-context.ts        useApi(), useAuth()
│   ├── api-provider.tsx      <ApiProvider>: client + session + TanStack Query
│   ├── multipart.ts          fileUpload() / formUpload() for multipart endpoints
│   ├── request.ts            toId(), isNumericId(), notRetried, QueryParams/JsonBody/... helpers
│   └── common.dto.ts         DTOs shared by several areas (ReorderDto, PageMetaDto, ...)
├── <area>/               one folder per group of endpoints
│   ├── <area>.dto.ts         request/response DTOs of the area
│   ├── <area>.types.ts       area types derived from the DTOs (query params, enums, inputs)
│   ├── <area>.api.ts         create<Area>Api(client) + use<Area>Api(): one function per endpoint
│   ├── <area>.keys.ts        TanStack Query keys of the area
│   ├── <area>.queries.ts     query hooks and cache helpers (useXxx, useStoreXxx)
│   └── index.ts              the area's public surface
└── query-keys.ts         all areas' keys in one `queryKeys` object (for cross-area cache work)
```

## Areas

| Folder       | Endpoints                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------- |
| `auth`       | `/auth/*`: register, login, logout, passwords, account deletion                           |
| `catalog`    | `/public/*`: subjects, courses, prices, reviews, tutor pages, coming soon, quotes, places |
| `profile`    | `/student/profile`: own profile and photo                                                 |
| `enrolments` | enrol/unenrol, My Courses, continue learning, outline, progress, weak areas               |
| `lessons`    | lesson details, video playback, completion, watch-progress heartbeat                      |
| `quizzes`    | quiz overview, attempts, answers, submit, attempt review                                  |
| `orders`     | buy paid courses: quote with promo code, place, list, cancel                              |
| `reviews`    | my review of a course                                                                     |
| `reports`    | problem reports on a lesson                                                               |
| `feedback`   | pilot feedback about the app                                                              |

`catalog/catalog.api.ts` has no `'use client'`: server pages call
`createCatalogApi()` with the server client (`src/lib/server-api.ts`), and
components use `useCatalogApi()` from `catalog.queries.ts`.

## Usage

```tsx
import { useEnrolmentsApi } from '@/api/enrolments';
import { queryKeys } from '@/api/query-keys';

const enrolments = useEnrolmentsApi(); // the area's calls
const progress = useQuery({
  queryKey: queryKeys.courseProgress(courseId),
  queryFn: () => enrolments.progress(courseId),
});
```

- IDs are passed as the strings the DTOs carry; the API functions convert them
  for the path.
- Every function resolves with the response DTO or throws `ApiError` /
  `NetworkError` (from `@/api/core`).

## Adding an endpoint

1. `pnpm api:sync && pnpm api:generate` to refresh `core/generated/schema.ts`.
2. Re-export any new DTOs from the area's `<area>.dto.ts`.
3. Add a function to `create<Area>Api` in `<area>.api.ts` (and a query hook in
   `<area>.queries.ts` if it is a read). A new area gets a new folder with the
   same files.
