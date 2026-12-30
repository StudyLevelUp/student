import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { PageFrame } from '@/components/common/page';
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
    <PageFrame className="max-w-[51.5rem] md:gap-8">
      <RequireAuth>
        <QuizReview attemptId={attemptId} />
      </RequireAuth>
    </PageFrame>
  );
}
