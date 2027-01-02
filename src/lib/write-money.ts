/**
 * "LKR 5,000", in Sinhala "රු. 5,000". The Sinhala is written here because many
 * browsers do not know it, and the price would change while the page loads.
 */
export function writeMoney(amount: number, locale: string, currency = 'LKR'): string {
  if (locale === 'si' && currency === 'LKR') {
    const digits = new Intl.NumberFormat('en', { maximumFractionDigits: 0 }).format(
      Math.abs(amount),
    );
    return `${amount < 0 ? '-' : ''}රු.\u00a0${digits}`;
  }
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
