import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import proxy from './proxy';

/** Where the proxy sends a request: the page it shows, or the redirect. */
function visit(path: string, cookie = '') {
  const response = proxy(
    new NextRequest(`https://site.test${path}`, { headers: cookie ? { cookie } : {} }),
  );
  const shown = response.headers.get('x-middleware-rewrite');
  const to = response.headers.get('location');
  return {
    page: shown ? new URL(shown).pathname : null,
    redirect: to ? new URL(to).pathname : null,
    frame: response.headers.get('X-Frame-Options'),
  };
}

const STUDENT = 'elearner_signed_in=1';

describe('the front page address', () => {
  it('shows visitors the front page', () => {
    expect(visit('/').page).toBe('/en');
    expect(visit('/si').page).not.toBe('/si/home');
  });

  it('shows signed-in students their Home, in their language', () => {
    expect(visit('/', STUDENT).page).toBe('/en/home');
    expect(visit('/si', STUDENT).page).toBe('/si/home');
    expect(visit('/', `${STUDENT}; NEXT_LOCALE=si`).redirect).toBe('/si');
  });

  it('sends the inside address of Home to the front page address', () => {
    expect(visit('/home').redirect).toBe('/');
    expect(visit('/si/home', STUDENT).redirect).toBe('/si');
  });

  it('leaves the other pages alone', () => {
    expect(visit('/courses', STUDENT).page).toBe('/en/courses');
  });

  it('keeps the security headers on both', () => {
    expect(visit('/').frame).toBe('DENY');
    expect(visit('/', STUDENT).frame).toBe('DENY');
  });
});
