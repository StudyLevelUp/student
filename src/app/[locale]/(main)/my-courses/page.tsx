import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { RequireAuth } from '@/shared/components/require-auth';
import { MyCourses } from '@/components/my-courses/my-courses';
import { getSubjects } from '@/lib/server-api';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('myCourses');
  return { title: t('metaTitle'), robots: { index: false } };
}

/** My Courses (S-DASH-01). Personal data, so it loads in the browser. */
export default async function MyCoursesPage() {
  // Public subjects, for the "start with a subject" links when there are no courses yet.
  const subjects = await getSubjects().catch(() => []);
  return (
    // The list's grey area runs down to the footer.
    <div className="-mb-16 pb-16">
      <RequireAuth>
        <MyCourses subjects={subjects} />
      </RequireAuth>
    </div>
  );
}
