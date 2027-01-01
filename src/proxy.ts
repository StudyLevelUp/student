import { routing, type Locale } from '@/i18n/routing';
import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_HINT_COOKIE, STUDENT_HOME } from '@/lib/session-hint';

const handleLocale = createMiddleware(routing);

/** An unprefixed path is English; /si/... is Sinhala. */
function hasLocalePrefix(pathname: string): boolean {
  return routing.locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
}

/** The language of a front page address (`/` or `/si`), or null for any other page. */
function frontPageLocale(pathname: string): Locale | null {
  if (pathname === '/') return routing.defaultLocale;
  return routing.locales.find((locale) => pathname === `/${locale}`) ?? null;
}

/**
 * A signed-in student's own Home, shown at the front page's address. Choosing
 * here, not in the page, lets visitors get a ready copy of the front page.
 */
function studentHome(request: NextRequest, locale: Locale): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${STUDENT_HOME}`;
  const response = NextResponse.rewrite(url);
  for (const cookie of handleLocale(request).cookies.getAll()) response.cookies.set(cookie);
  return response;
}

function route(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const saved = request.cookies.get('NEXT_LOCALE')?.value;
  if (saved === 'si' && !hasLocalePrefix(pathname)) {
    return NextResponse.redirect(
      new URL(`/si${pathname === '/' ? '' : pathname}${search}`, request.url),
    );
  }
  // Home has one address, the front page's.
  if (
    pathname.endsWith(STUDENT_HOME) &&
    frontPageLocale(pathname.slice(0, -STUDENT_HOME.length) || '/')
  ) {
    return NextResponse.redirect(
      new URL(pathname.slice(0, -STUDENT_HOME.length) || '/', request.url),
    );
  }
  const locale = frontPageLocale(pathname);
  const signedIn = request.cookies.get(SESSION_HINT_COOKIE)?.value === '1';
  return locale && signedIn ? studentHome(request, locale) : handleLocale(request);
}

/**
 * Locale handling, the student's Home, and security headers.
 *
 * English is the default for everyone (the browser language is ignored, see
 * routing.ts). Someone who chose Sinhala with the language switch has the
 * NEXT_LOCALE cookie, so unprefixed links take them to the Sinhala page.
 *
 * Auth is NOT checked here: the access token lives in memory in the browser,
 * so protected pages guard themselves.
 */
export default function proxy(request: NextRequest) {
  const response = route(request);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return response;
}

export const config = {
  // Everything except API routes, Next internals and files with an extension.
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
