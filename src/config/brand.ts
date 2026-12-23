/**
 * Product identity in one place: renaming the product (or swapping the logo)
 * is a change to this file and to the logo component only.
 */
export const brand = {
  /** Short product name, used in titles, headers and the web app manifest. */
  name: 'Uniwings',
  /** Shown under the logo and in page descriptions, per interface language. */
  tagline: {
    si: 'A/L සඳහා ඔබේ ස්වයං අධ්‍යයන සහකරු',
    en: 'Your self-study companion for A/L',
  },
  /** App names in the browser tab and the installed app. */
  apps: {
    student: 'Uniwings',
    tutor: 'Uniwings Tutor',
    admin: 'Uniwings Admin',
  },
  /** Theme colour of the browser UI on mobile (matches --color-primary). */
  themeColor: '#1C3AA9',
  /** Contact for the pilot (feedback, privacy questions). */
  supportEmail: 'hello@sisu.lk',
} as const;

export type Brand = typeof brand;
