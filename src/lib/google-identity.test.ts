import { describe, expect, it } from 'vitest';
import { buttonWidth } from './google-identity';

describe('buttonWidth', () => {
  it("stays within Google's limits", () => {
    expect(buttonWidth(358.4)).toBe(358);
    expect(buttonWidth(900)).toBe(400);
    expect(buttonWidth(0)).toBe(200);
  });
});
