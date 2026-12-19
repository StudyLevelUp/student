import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { RequireAuth } from '@/shared/components/require-auth';
import { MyCourses } from '@/components/my-courses/my-courses';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('myCourses');
  return { title: t('metaTitle'), robots: { index: false } };
}

/** My Courses (S-DASH-01). Personal data, so it loads in the browser. */
export default async function MyCoursesPage() {
  const t = await getTranslations('myCourses');
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-6 md:py-8">
      <h1 className="text-2xl font-bold md:text-3xl">{t('title')}</h1>
      <RequireAuth>
        <MyCourses />
      </RequireAuth>
    </div>
  );
}
