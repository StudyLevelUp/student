/**
 * "Continue with Google": our own button opens Google's account page, and Google
 * comes back to /login/google with an ID token after the `#`, which the API checks.
 * https://developers.google.com/identity/openid-connect/openid-connect
 */
const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
/** Must be listed, with the app's address, in the Google client's redirect URIs. */
export const GOOGLE_RETURN_PATH = '/login/google';
const KEY = 'elearner.google';

/** What this tab remembers while the student is at Google. */
export interface GoogleAttempt {
  /** Proves that the answer belongs to this tab's own request. */
  state: string;
  /** Proves that the token was made for this request. */
  nonce: string;
  /** Where to go after logging in. */
  returnTo: string;
  /** The page with the button, for a student who changes their mind. */
  from: string;
}

export type GoogleAnswer =
  | { kind: 'credential'; credential: string }
  /** The student closed Google's page or said no. */
  | { kind: 'cancelled' }
  | { kind: 'failed' };

function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function googleAuthUrl(options: {
  clientId: string;
  origin: string;
  locale: string;
  attempt: Pick<GoogleAttempt, 'state' | 'nonce'>;
}): string {
  const query = new URLSearchParams({
    client_id: options.clientId,
    redirect_uri: options.origin + GOOGLE_RETURN_PATH,
    response_type: 'id_token',
    scope: 'openid email profile',
    state: options.attempt.state,
    nonce: options.attempt.nonce,
    // Shared family computers: always ask which account.
    prompt: 'select_account',
    hl: options.locale,
  });
  return `${AUTHORIZE_URL}?${query.toString()}`;
}

/** Leaves for Google's account page. */
export function openGoogle(options: {
  clientId: string;
  locale: string;
  returnTo: string;
  from: string;
}): void {
  const attempt: GoogleAttempt = {
    state: randomId(),
    nonce: randomId(),
    returnTo: options.returnTo,
    from: options.from,
  };
  sessionStorage.setItem(KEY, JSON.stringify(attempt));
  const { clientId, locale } = options;
  window.location.assign(
    googleAuthUrl({ clientId, locale, origin: window.location.origin, attempt }),
  );
}

export function parseGoogleAttempt(raw: string | null): GoogleAttempt | null {
  try {
    const value = JSON.parse(raw ?? 'null') as Partial<GoogleAttempt> | null;
    return typeof value?.state === 'string' &&
      typeof value.nonce === 'string' &&
      typeof value.returnTo === 'string' &&
      typeof value.from === 'string'
      ? { state: value.state, nonce: value.nonce, returnTo: value.returnTo, from: value.from }
      : null;
  } catch {
    return null;
  }
}

/** The attempt this tab started. It works once. */
export function takeGoogleAttempt(): GoogleAttempt | null {
  try {
    const attempt = parseGoogleAttempt(sessionStorage.getItem(KEY));
    sessionStorage.removeItem(KEY);
    return attempt;
  } catch {
    return null;
  }
}

/** Only compared with our own nonce here; the API checks the token itself. */
function nonceOf(idToken: string): unknown {
  try {
    const payload = (idToken.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/');
    return (JSON.parse(atob(payload)) as { nonce?: unknown }).nonce;
  } catch {
    return undefined;
  }
}

/** Reads what Google put after the `#`. */
export function readGoogleAnswer(hash: string, attempt: GoogleAttempt | null): GoogleAnswer {
  const answer = new URLSearchParams(hash.replace(/^#/, ''));
  if (answer.get('state') !== attempt?.state) return { kind: 'failed' };
  if (answer.get('error') === 'access_denied') return { kind: 'cancelled' };
  const credential = answer.get('id_token');
  if (!credential || nonceOf(credential) !== attempt.nonce) return { kind: 'failed' };
  return { kind: 'credential', credential };
}
