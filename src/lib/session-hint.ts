/**
 * The access token lives in memory, so the server cannot tell who is signed
 * in. This cookie is only a HINT the browser keeps in step with the session
 * (see SessionHint): Home uses it to choose between the landing page and the
 * student's own Home. It grants nothing; every API call still needs a token.
 */
export const SESSION_HINT_COOKIE = 'elearner_signed_in';
export const SESSION_HINT_MAX_AGE = 60 * 60 * 24 * 30;
