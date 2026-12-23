/**
 * "Popular" searches under the landing page's search box. Each `q` is sent to
 * the search page as typed; the label is shown in the visitor's language.
 *
 * Keep these to words that find courses today (checked against the catalogue
 * on 2026-12-23), and update them as the catalogue grows.
 */
export const POPULAR_SEARCHES = [
  { q: "Newton's laws", label: { en: "Newton's laws", si: 'නිව්ටන්ගේ නියම' } },
  { q: 'Mechanics', label: { en: 'Mechanics', si: 'යාන්ත්‍ර විද්‍යාව' } },
  { q: 'Differentiation', label: { en: 'Differentiation', si: 'අවකලනය' } },
  { q: 'Kinematics', label: { en: 'Kinematics', si: 'චාලක විද්‍යාව' } },
] as const;
