import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { RequireAuth } from '@/shared/components/require-auth';
import { LessonPlayer } from '@/components/learn/lesson-player';
import { parseId } from '@/lib/server-api';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('player');
  return { title: t('metaTitle'), robots: { index: false } };
}

/** The lesson player (S-PLY-01 to S-PLY-13). Personal data, so it loads in the browser. */
export default async function LessonPage({
  params,
}: PageProps<'/[locale]/learn/[courseId]/[lessonId]'>) {
  const { courseId, lessonId } = await params;
  if (parseId(courseId) === null || parseId(lessonId) === null) notFound();
  return (
    <RequireAuth>
      <LessonPlayer courseId={courseId} lessonId={lessonId} />
    </RequireAuth>
  );
}
