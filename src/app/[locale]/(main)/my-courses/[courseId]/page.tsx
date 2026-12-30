import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { PageFrame } from '@/components/common/page';
import { RequireAuth } from '@/shared/components/require-auth';
import { CourseProgress } from '@/components/my-courses/course-progress';
import { parseId } from '@/lib/server-api';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('courseProgress');
  return { title: t('metaTitle'), robots: { index: false } };
}

/** Course progress (S-DASH-02..04, S-QZ-11, S-RAT-01). */
export default async function CourseProgressPage({
  params,
}: PageProps<'/[locale]/my-courses/[courseId]'>) {
  const { courseId } = await params;
  if (parseId(courseId) === null) notFound();
  return (
    <PageFrame>
      <RequireAuth>
        <CourseProgress courseId={courseId} />
      </RequireAuth>
    </PageFrame>
  );
}
