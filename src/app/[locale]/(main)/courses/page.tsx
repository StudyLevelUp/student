import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ComingSoonRow } from '@/components/catalogue/coming-soon-row';
import { SubjectChips } from '@/components/catalogue/catalogue-controls';
import { CourseResults } from '@/components/catalogue/course-results';
import { parseCatalogueParams } from '@/lib/catalogue-params';
import { getComingSoon, getCourses, getQuotes, getSubjects } from '@/lib/server-api';
import { valueOr } from '@/lib/settle';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('allCourses');
  return { title: t('metaTitle') };
}

/** The whole catalogue for everyone: subject filter, sort and pages. */
export default async function CoursesPage({ searchParams }: PageProps<'/[locale]/courses'>) {
  const params = { ...parseCatalogueParams(await searchParams), q: undefined };
  const [courses, subjects, comingSoon] = await Promise.allSettled([
    getCourses(params),
    getSubjects(),
    getComingSoon(),
  ]);
  const page = valueOr(courses, null);
  const emptyQuotes =
    page?.items.length === 0 ? await getQuotes('empty_state').catch(() => []) : [];
  const t = await getTranslations();
  const subjectList = valueOr(subjects, []);

  return (
    <div className="-mb-16 pb-16">
      <section className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 pt-8 md:px-6 md:pt-11">
          <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] md:text-[2.5rem]">
            {t('allCourses.title')}
          </h1>
          <p className="max-w-2xl text-text-muted md:text-[1.0625rem]">{t('allCourses.lead')}</p>
          {subjectList.length > 0 ? (
            <div className="mt-4 md:mt-6">
              <SubjectChips
                subjects={subjectList}
                params={params}
                pathname="/courses"
                variant="tabs"
              />
            </div>
          ) : (
            <div className="h-6" />
          )}
        </div>
      </section>
      <div className="mx-auto flex max-w-[1200px] flex-col gap-14 px-4 py-6 md:px-6 md:py-8">
        <CourseResults
          page={page}
          subjects={subjectList}
          params={params}
          pathname="/courses"
          emptyTitle={t('catalogue.emptyTitle')}
          emptyText={t('catalogue.emptyText')}
          emptyQuote={emptyQuotes[0]?.quoteText}
          hideSubjects
        />
        <ComingSoonRow items={valueOr(comingSoon, [])} />
      </div>
    </div>
  );
}
