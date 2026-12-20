'use client';

import { useFormatter } from 'next-intl';
import { useCallback } from 'react';

/** Formats an amount in rupees (whole LKR, as the API sends it) for the current language. */
export function useMoney(): (amount: number, currency?: string) => string {
  const format = useFormatter();
  return useCallback(
    (amount: number, currency = 'LKR') =>
      format.number(amount, { style: 'currency', currency, maximumFractionDigits: 0 }),
    [format],
  );
}
