import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { RequireAuth } from '@/shared/components/require-auth';
import { QuizAttempt } from '@/components/quiz/quiz-attempt';
import { parseId } from '@/lib/server-api';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('quiz');
  return { title: t('metaTitle'), robots: { index: false } };
}

/** Quiz attempt, one question per page (S-QZ-02, 03, 09, 13). */
export default async function QuizAttemptPage({
  params,
}: PageProps<'/[locale]/quiz/attempts/[attemptId]'>) {
  const { attemptId } = await params;
  if (parseId(attemptId) === null) notFound();
  return (
    <RequireAuth>
      <QuizAttempt attemptId={attemptId} />
    </RequireAuth>
  );
}
