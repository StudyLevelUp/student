/** The value of a settled promise, or the fallback when it failed (optional page sections). */
export function valueOr<T, F>(result: PromiseSettledResult<T>, fallback: F): T | F {
  if (result.status === 'fulfilled') return result.value;
  console.warn('Optional page data failed to load', result.reason);
  return fallback;
}
