import { describe, expect, it } from 'vitest';
import { writeMoney } from './write-money';

describe('writeMoney', () => {
  it('writes rupees in the language of the page', () => {
    expect(writeMoney(5000, 'si')).toBe('රු.\u00a05,000');
    expect(writeMoney(-20, 'si')).toBe('-රු.\u00a020');
    expect(writeMoney(5000, 'en')).toBe('LKR\u00a05,000');
  });
});
