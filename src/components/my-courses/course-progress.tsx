'use client';

import { isApiError } from '@/api/core';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { TrophyIllustration } from '@/ui/components/illustrations';
import { ProgressBar } from '@/ui/components/progress-bar';
import { ProgressRing } from '@/ui/components/progress-ring';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ClipboardCheck, PlayCircle } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { ReviewPrompt } from '@/components/review/review-dialog';
import { noRetryOnApiError } from '@/components/quiz/quiz-queries';
import { syllabusTitle } from '@/shared/lib/format';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useEnrolmentsApi } from '@/api/enrolments';

/** Course progress (S-DASH-02, 03, 04, S-QZ-11, S-RAT-01). */
export function CourseProgress({ courseId }: { courseId: string }) {
  const t = useTranslations('courseProgress');
  const tq = useTranslations('quiz');
  const tp = useTranslations('player');
  const tc = useTranslations('common');
  const format = useFormatter();
  const locale = useLocale();
  const enrolments = useEnrolmentsApi();

  const progress = useQuery({
    queryKey: queryKeys.courseProgress(courseId),
    queryFn: () => enrolments.progress(courseId),
    retry: noRetryOnApiError,
  });
  const weak = useQuery({
    queryKey: queryKeys.weakAreas(courseId),
    queryFn: () => enrolments.weakAreas(courseId),
    retry: noRetryOnApiError,
  });

  const back = (
    <Button asChild variant="ghost" size="sm" className="self-start">
      <Link href={routes.myCourses}>
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('backToMyCourses')}
      </Link>
    </Button>
  );

  if (progress.isPending) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label={tc('loading')}>
        <Skeleton className="h-9 w-1/2" />
        <Skeleton className="h-48 w-full rounded-card" />
        <Skeleton className="h-32 w-full rounded-card" />
      </div>
    );
  }
  if (progress.isError) {
    const forbidden = isApiError(progress.error) && [403, 404].includes(progress.error.status);
    return forbidden ? (
      <EmptyState
        title={tp('notEnrolledTitle')}
        description={tp('notEnrolledText')}
        action={
          <Button asChild>
            <Link href={routes.myCourses}>{t('backToMyCourses')}</Link>
          </Button>
        }
      />
    ) : (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void progress.refetch()}>{tc('retry')}</Button>}
      />
    );
  }

  const data = progress.data;
  const completed = data.status === 'COMPLETED';
  const percent = Math.round(data.progressPercent);

  return (
    <div className="flex flex-col gap-6">
      {back}
      <header className="flex flex-col gap-1">
        <p className="text-sm text-text-muted">{t('title')}</p>
        <h1 className="text-2xl font-bold md:text-3xl">{data.title}</h1>
      </header>

      {completed ? (
        <section className="flex flex-col items-center gap-2 rounded-card bg-accent-soft px-5 py-6 text-center sm:flex-row sm:text-left">
          <TrophyIllustration className="h-20 shrink-0" />
          <div>
            <h2 className="text-xl font-semibold text-accent-dark">{t('completedTitle')}</h2>
            {data.completedAt ? (
              <p>
                {t('completedText', {
                  date: format.dateTime(new Date(data.completedAt), { dateStyle: 'long' }),
                })}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="flex flex-col items-center gap-5 rounded-card border border-border bg-surface p-5 shadow-soft sm:flex-row">
        <ProgressRing value={percent} label={t('ringLabel', { percent })} size={140}>
          <span className="text-3xl font-bold">{percent}%</span>
        </ProgressRing>
        <div className="flex flex-1 flex-col gap-2 text-center sm:text-left">
          <p className="text-lg font-semibold">
            {t('lessons', { completed: data.lessonsCompleted, total: data.lessonsTotal })}
          </p>
          {data.requiredQuizzesTotal > 0 ? (
            <p className="text-text-muted">
              {t('requiredQuizzes', {
                passed: data.requiredQuizzesPassed,
                total: data.requiredQuizzesTotal,
              })}
            </p>
          ) : null}
          <Button asChild className="mt-2 self-center sm:self-start">
            <Link href={routes.learn(courseId)}>
              <PlayCircle aria-hidden="true" className="size-5" />
              {t('continue')}
            </Link>
          </Button>
        </div>
      </section>

      {completed ? <ReviewPrompt courseId={courseId} variant="card" /> : null}

      {data.units.length > 0 ? (
        <section aria-labelledby="units-title" className="flex flex-col gap-3">
          <h2 id="units-title" className="text-lg font-semibold">
            {t('unitsTitle')}
          </h2>
          <ul className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
            {data.units.map((unit) => (
              <li key={unit.id} className="flex flex-col gap-1.5">
                <div className="flex justify-between gap-3">
                  <span className="font-medium">{unit.title}</span>
                  <span className="text-sm whitespace-nowrap text-text-muted">
                    {t('lessons', { completed: unit.lessonsCompleted, total: unit.lessonsTotal })}
                  </span>
                </div>
                <ProgressBar
                  value={unit.lessonsTotal ? (unit.lessonsCompleted / unit.lessonsTotal) * 100 : 0}
                  label={unit.title}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="quizzes-title" className="flex flex-col gap-3">
        <h2 id="quizzes-title" className="text-lg font-semibold">
          {t('quizzesTitle')}
        </h2>
        {data.quizzes.length === 0 ? (
          <p className="text-text-muted">{t('noQuizzes')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {data.quizzes.map((quiz) => (
              <li key={quiz.quizId}>
                <Link
                  href={routes.quiz(courseId, quiz.quizId)}
                  className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface px-4 py-3 hover:border-primary"
                >
                  <ClipboardCheck aria-hidden="true" className="size-5 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{quiz.title}</span>
                    <span className="block text-sm text-text-muted">
                      {quiz.attemptCount > 0
                        ? t('attempts', { count: quiz.attemptCount })
                        : t('notAttempted')}
                      {quiz.isRequired ? ` · ${tq('required')}` : ''}
                    </span>
                  </span>
                  {quiz.bestScorePercent !== null ? (
                    <span className="text-sm font-semibold tabular-nums">
                      {t('best', { score: Math.round(quiz.bestScorePercent) })}
                    </span>
                  ) : null}
                  <Badge
                    tone={
                      quiz.status === 'PASSED'
                        ? 'success'
                        : quiz.status === 'NOT_ATTEMPTED'
                          ? 'neutral'
                          : 'primary'
                    }
                  >
                    {tp(`quizStatus.${quiz.status}`)}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="weak-title" className="flex flex-col gap-3">
        <div>
          <h2 id="weak-title" className="text-lg font-semibold">
            {t('weakTitle')}
          </h2>
          {weak.data && weak.data.submittedAttempts > 0 ? (
            <p className="text-sm text-text-muted">{t('weakIntro')}</p>
          ) : null}
        </div>
        {weak.isPending ? (
          <Skeleton className="h-24 w-full rounded-card" />
        ) : !weak.data || weak.data.submittedAttempts === 0 ? (
          <p className="text-text-muted">{t('weakNoAttempts')}</p>
        ) : weak.data.areas.length === 0 ? (
          <p className="text-text-muted">{t('weakNone')}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {weak.data.areas.map((area) => (
              <li
                key={area.subunitId}
                className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm text-text-muted">{area.unitTitle}</p>
                    <p className="font-semibold">
                      {area.syllabusSubunit
                        ? `${area.syllabusSubunit.code} · ${syllabusTitle(area.syllabusSubunit, locale)}`
                        : area.subunitTitle}
                    </p>
                  </div>
                  <Badge tone="warning">{t('weakCount', { count: area.wrongAnswerCount })}</Badge>
                </div>
                <ul className="flex flex-col gap-1">
                  {area.lessons.map((lesson) => (
                    <li key={lesson.id}>
                      <Link
                        href={routes.lesson(courseId, lesson.id)}
                        className="inline-flex min-h-11 items-center gap-2 text-primary hover:underline"
                      >
                        <PlayCircle aria-hidden="true" className="size-4" />
                        {lesson.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
