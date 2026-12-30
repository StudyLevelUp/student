import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { PageFrame } from '@/components/common/page';
import { RequireAuth } from '@/shared/components/require-auth';
import { QuizIntro } from '@/components/quiz/quiz-intro';
import { parseId } from '@/lib/server-api';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('quiz');
  return { title: t('metaTitle'), robots: { index: false } };
}

/** Quiz intro (S-QZ-01, 05, 11, 13). */
export default async function QuizIntroPage({
  params,
}: PageProps<'/[locale]/learn/[courseId]/quiz/[quizId]'>) {
  const { courseId, quizId } = await params;
  if (parseId(courseId) === null || parseId(quizId) === null) notFound();
  return (
    <PageFrame>
      <RequireAuth>
        <QuizIntro courseId={courseId} quizId={quizId} />
      </RequireAuth>
    </PageFrame>
  );
}
