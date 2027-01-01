/**
 * The access token lives in memory, so the server cannot tell who is signed
 * in. This cookie is only a HINT the browser keeps in step with the session
 * (see SessionHint): proxy.ts uses it to choose between the landing page and the
 * student's own Home. It grants nothing; every API call still needs a token.
 */
export const SESSION_HINT_COOKIE = 'elearner_signed_in';
export const SESSION_HINT_MAX_AGE = 60 * 60 * 24 * 30;

/** Where a student's Home really is; students see it at `/` (see proxy.ts). */
export const STUDENT_HOME = '/home';

/** What the hint cookie says now (browser only). */
export function readSessionHint(): boolean {
  return document.cookie.split('; ').includes(`${SESSION_HINT_COOKIE}=1`);
}

export function writeSessionHint(signedIn: boolean): void {
  document.cookie = signedIn
    ? `${SESSION_HINT_COOKIE}=1; Path=/; Max-Age=${String(SESSION_HINT_MAX_AGE)}; SameSite=Lax`
    : `${SESSION_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}
