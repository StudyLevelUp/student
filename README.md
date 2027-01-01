# eLearner Student App

The Student App of **eLearner** (elearner.lk), the A/L self-study platform, as a single,
self-contained Next.js project. Students browse and preview courses, enrol,
watch lessons, take quizzes, follow their progress, review courses and send
feedback.

The [Tutor App](https://github.com/StudyLevelUp/tutor) and the Admin App are
separate repositories with the same design system in `src/ui`. Every API call
lives in [`src/api`](src/api/README.md).

## Quick start

Requirements: **Node 26** (`.nvmrc`), **pnpm 12**, and the NestJS API running
locally (see the [BE repository](https://github.com/StudyLevelUp/BE)).

```bash
pnpm install
cp .env.example .env.local
pnpm dev            # http://localhost:5173
```

In development, open **/system** to check that the app reaches the API and the database.

Demo student (after the BE seed): `0771000001`, password `Demo#Kandy2026`.

## Scripts

| Script                 | What it does                                                |
| ---------------------- | ----------------------------------------------------------- |
| `pnpm dev`             | Development server on port 5173                             |
| `pnpm build` / `start` | Production build / server                                   |
| `pnpm typecheck`       | `next typegen` + `tsc`                                      |
| `pnpm lint`            | ESLint                                                      |
| `pnpm test`            | Vitest unit tests                                           |
| `pnpm format`          | Prettier                                                    |
| `pnpm api:sync`        | Copy the API's OpenAPI document into `openapi/openapi.json` |
| `pnpm api:generate`    | Regenerate `src/api/core/generated/schema.ts` from it       |
| `pnpm check`           | format check, lint, typecheck and tests                     |

CI runs the same checks plus a production build on every pull request.

## Layout

```
openapi/            The API's OpenAPI document and the script that syncs it
src/
  api/              All API calls, one folder per area (see src/api/README.md)
    core/           HTTP client, session, errors, provider, generated types
    auth/ catalog/ enrolments/ lessons/ quizzes/ ...
  app/              Next.js App Router routes ([locale]/...)
  components/       Student App screens and their parts
  content/          Landing page content
  shared/           Components and helpers shared with the Tutor App
  ui/               Design system (components, utils, global styles)
  config/           Brand and public env validation
  i18n/             Routing, navigation, request config and messages (en, si)
  lib/              App helpers (routes, player, server-side catalogue reads)
  proxy.ts          Locale handling (English by default, Sinhala under /si)
```

Public pages (home, course list, course and tutor pages) are rendered on the
server from `src/lib/server-api.ts`, which uses the same `src/api/catalog`
calls as the browser and caches answers for 60 seconds.

## Environment

| Variable                       | Example                 | Notes                                                          |
| ------------------------------ | ----------------------- | -------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`          | `http://localhost:3000` | The API, without `/api/v1`                                     |
| `NEXT_PUBLIC_APP_URL`          | `http://localhost:5173` | This app's public URL; must be in the API's `CORS_ORIGINS`     |
| `NEXT_PUBLIC_ENABLE_MOCKS`     | `false`                 | Reserved for mock mode                                         |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | empty                   | OAuth client id for "Continue with Google"; empty turns it off |
| `API_INTERNAL_URL`             | (optional)              | Server-only API address for server rendering                   |

`NEXT_PUBLIC_*` values are built into the app: change them, then rebuild.

## Deploying on Vercel

1. Import this repository in Vercel (framework: Next.js; no other settings).
2. Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_APP_URL` for Production (and
   Preview if used).
3. On the API, add the app's URL to `CORS_ORIGINS` and set `STUDENT_APP_URL`.

Sign-in uses an `httpOnly` refresh cookie set by the API. A `*.vercel.app`
app and an API on another domain are different sites, so browsers do not send
that cookie between them and students are signed out when they reload. For a
real launch, serve the app and the API under one domain (for example
`elearner.lk` and `api.elearner.lk`) with `COOKIE_SECURE=true` and
`COOKIE_SAMESITE=lax` on the API.

> On Windows, run Vitest from the drive path as Windows reports it (`F:\...`,
> upper-case drive letter). Started from a lower-case path, Vitest can load two
> copies of itself and every test file fails.
