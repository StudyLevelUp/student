import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { RequireAuth } from '@/shared/components/require-auth';
import { QuizReview } from '@/components/quiz/quiz-review';
import { parseId } from '@/lib/server-api';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('quiz');
  return { title: t('answersTitle'), robots: { index: false } };
}

/** Answer review (S-QZ-10). */
export default async function QuizReviewPage({
  params,
}: PageProps<'/[locale]/quiz/attempts/[attemptId]/review'>) {
  const { attemptId } = await params;
  if (parseId(attemptId) === null) notFound();
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:py-8">
      <RequireAuth>
        <QuizReview attemptId={attemptId} />
      </RequireAuth>
    </div>
  );
}
