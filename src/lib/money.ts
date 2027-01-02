'use client';

import { useLocale } from 'next-intl';
import { useCallback } from 'react';
import { writeMoney } from './write-money';

/** Formats an amount in rupees (whole LKR, as the API sends it) for the current language. */
export function useMoney(): (amount: number, currency?: string) => string {
  const locale = useLocale();
  return useCallback((amount, currency) => writeMoney(amount, locale, currency), [locale]);
}
