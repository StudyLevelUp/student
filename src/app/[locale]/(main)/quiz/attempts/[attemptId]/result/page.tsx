import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { PageFrame } from '@/components/common/page';
import { RequireAuth } from '@/shared/components/require-auth';
import { QuizResult } from '@/components/quiz/quiz-result';
import { parseId } from '@/lib/server-api';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('quiz');
  return { title: t('resultTitle'), robots: { index: false } };
}

/** Quiz result (S-QZ-04..08). */
export default async function QuizResultPage({
  params,
}: PageProps<'/[locale]/quiz/attempts/[attemptId]/result'>) {
  const { attemptId } = await params;
  if (parseId(attemptId) === null) notFound();
  return (
    <PageFrame>
      <RequireAuth>
        <QuizResult attemptId={attemptId} />
      </RequireAuth>
    </PageFrame>
  );
}
