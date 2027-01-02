import { describe, expect, it } from 'vitest';
import {
  googleAuthUrl,
  parseGoogleAttempt,
  readGoogleAnswer,
  type GoogleAttempt,
} from './google-identity';

const attempt: GoogleAttempt = { state: 's1', nonce: 'n1', returnTo: '/cart', from: '/login' };
const token = (payload: object) => `h.${btoa(JSON.stringify(payload))}.s`;

describe('googleAuthUrl', () => {
  it('asks Google for an ID token that comes back to this app', () => {
    const url = new URL(
      googleAuthUrl({ clientId: 'id', origin: 'https://elearner.lk', locale: 'si', attempt }),
    );
    expect(url.origin).toBe('https://accounts.google.com');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: 'id',
      redirect_uri: 'https://elearner.lk/login/google',
      response_type: 'id_token',
      state: 's1',
      nonce: 'n1',
      hl: 'si',
    });
  });
});

describe('readGoogleAnswer', () => {
  it('accepts the token of this attempt', () => {
    const credential = token({ nonce: 'n1' });
    expect(readGoogleAnswer(`#state=s1&id_token=${credential}`, attempt)).toEqual({
      kind: 'credential',
      credential,
    });
  });

  it('refuses an answer this tab did not ask for', () => {
    const good = token({ nonce: 'n1' });
    expect(readGoogleAnswer(`#state=other&id_token=${good}`, attempt).kind).toBe('failed');
    expect(readGoogleAnswer(`#state=s1&id_token=${good}`, null).kind).toBe('failed');
    expect(readGoogleAnswer(`#state=s1&id_token=${token({ nonce: 'old' })}`, attempt).kind).toBe(
      'failed',
    );
    expect(readGoogleAnswer('#state=s1&id_token=broken', attempt).kind).toBe('failed');
    expect(readGoogleAnswer('', attempt).kind).toBe('failed');
  });

  it('knows when the student said no', () => {
    expect(readGoogleAnswer('#error=access_denied&state=s1', attempt).kind).toBe('cancelled');
  });
});

describe('parseGoogleAttempt', () => {
  it('reads what was saved and ignores anything else', () => {
    expect(parseGoogleAttempt(JSON.stringify(attempt))).toEqual(attempt);
    expect(parseGoogleAttempt(null)).toBeNull();
    expect(parseGoogleAttempt('{"state":1}')).toBeNull();
    expect(parseGoogleAttempt('nope')).toBeNull();
  });
});
