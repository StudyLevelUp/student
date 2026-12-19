/**
 * PLACEHOLDER figures for the landing page's numbers strip.
 *
 * These are NOT real yet: replace them with real figures (or load them from
 * the API) before launch. Values are formatted for the visitor's language;
 * `plus` adds a "+" after the number.
 */
export const LANDING_STATS = [
  { key: 'students', value: 12000, plus: true },
  { key: 'lessons', value: 350, plus: true },
  { key: 'questions', value: 4800, plus: true },
  { key: 'teachers', value: 25, plus: false },
] as const;

export type LandingStatKey = (typeof LANDING_STATS)[number]['key'];
