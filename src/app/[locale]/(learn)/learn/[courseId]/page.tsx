import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { RequireAuth } from '@/shared/components/require-auth';
import { OpenCourse } from '@/components/learn/open-course';
import { parseId } from '@/lib/server-api';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('player');
  return { title: t('metaTitle'), robots: { index: false } };
}

/** `/learn/:courseId` opens the lesson where the student left off (S-CAT-07). */
export default async function LearnCoursePage({ params }: PageProps<'/[locale]/learn/[courseId]'>) {
  const { courseId } = await params;
  if (parseId(courseId) === null) notFound();
  return (
    <RequireAuth>
      <OpenCourse courseId={courseId} />
    </RequireAuth>
  );
}
