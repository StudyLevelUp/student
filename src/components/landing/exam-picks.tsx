import { Link } from '@/i18n/navigation';
import { catalogueHref, type CatalogueParams } from '@/lib/catalogue-params';
import { routes } from '@/lib/routes';
import { getCourses, type CourseMedium } from '@/lib/server-api';
import { cn } from '@/ui/lib/utils';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { smallHeading } from './parts';

const MEDIUMS: readonly CourseMedium[] = ['SINHALA', 'ENGLISH', 'TAMIL'];
const YEARS_SHOWN = 2;
/** From December the A/L of that year is over or about to be: start at the next one. */
const LAST_MONTH = 10;

interface Pick {
  key: string;
  label: string;
  filter: Partial<CatalogueParams>;
  count: number;
}

/** How many courses a filter finds; 0 when it cannot be read, so its box is left out. */
async function countCourses(filter: Partial<CatalogueParams>): Promise<number> {
  return getCourses({ page: 1, sort: 'newest', ...filter })
    .then((page) => page.meta.total)
    .catch(() => 0);
}

/** "Find courses for your exam": the exam years and mediums that have courses. */
export async function ExamPicks() {
  const t = await getTranslations();
  const now = new Date();
  const first = now.getMonth() > LAST_MONTH ? now.getFullYear() + 1 : now.getFullYear();
  const counted = async (picks: Omit<Pick, 'count'>[]): Promise<Pick[]> => {
    const all = await Promise.all(
      picks.map(async (pick) => ({ ...pick, count: await countCourses(pick.filter) })),
    );
    return all.filter((pick) => pick.count > 0);
  };
  const [years, mediums] = await Promise.all([
    counted(
      [first, first + 1, first + 2].map((examYear) => ({
        key: String(examYear),
        label: t('courseCard.examYear', { year: String(examYear) }),
        filter: { examYear },
      })),
    ),
    counted(
      MEDIUMS.map((medium) => ({ key: medium, label: t(`medium.${medium}`), filter: { medium } })),
    ),
  ]);
  const picks = [...years.slice(0, YEARS_SHOWN), ...mediums];
  if (picks.length < 2) return null;

  return (
    <section aria-labelledby="exam-title" className="flex flex-col gap-3 md:gap-4">
      <h2 id="exam-title" className={smallHeading}>
        {t('landing.exam.title')}
      </h2>
      <ul
        className={cn(
          'grid grid-cols-2 gap-2.5 md:gap-3',
          picks.length === 3 && 'xl:grid-cols-3',
          picks.length === 4 && 'xl:grid-cols-4',
          picks.length > 4 && 'xl:grid-cols-5',
        )}
      >
        {picks.map((pick) => (
          <li key={pick.key}>
            <Link
              href={catalogueHref(routes.courses, pick.filter)}
              className="flex h-full items-center justify-between gap-3 rounded-card border border-border bg-surface px-3.5 py-3 transition-colors duration-150 hover:border-text md:px-5 md:py-4"
            >
              <span className="min-w-0">
                <span className="block text-[1.0625rem] leading-snug font-semibold tracking-[-0.025em] md:text-[1.375rem] xl:text-2xl">
                  {pick.label}
                </span>
                <span className="mt-0.5 block text-sm text-text-muted">
                  {t('catalogue.count', { count: pick.count })}
                </span>
              </span>
              <ArrowRight aria-hidden="true" className="hidden size-5 shrink-0 sm:block" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
