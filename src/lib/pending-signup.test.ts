import { describe, expect, it } from 'vitest';
import { parsePendingSignup } from './pending-signup';

describe('parsePendingSignup', () => {
  it('reads what was saved', () => {
    const signup = { signupToken: 'abc', email: 'a@example.com', resendAt: 5 };
    expect(parsePendingSignup(JSON.stringify(signup))).toEqual(signup);
  });

  it('ignores nothing, broken text and other shapes', () => {
    for (const raw of [null, '', '{', 'null', '{"email":"a@example.com"}']) {
      expect(parsePendingSignup(raw)).toBeNull();
    }
  });
});
