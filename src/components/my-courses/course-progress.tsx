'use client';

import { isApiError } from '@/api/core';
import type { CourseOutlineDto, WeakAreasDto } from '@/api/enrolments';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/ui/components/accordion';
import { ProgressBar } from '@/ui/components/progress-bar';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { Play } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { PageHeader, rowsBox } from '@/components/common/page';
import { Section, StatusDot } from '@/components/common/section';
import { StatusMark } from '@/components/common/status-mark';
import { ReviewPrompt } from '@/components/review/review-dialog';
import { useShortDuration } from '@/components/learn/player-outline';
import { noRetryOnApiError, useCourseOutline } from '@/components/quiz/quiz-queries';
import { clockTime, outlineLessons } from '@/lib/player';
import { syllabusTitle } from '@/shared/lib/format';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useEnrolmentsApi, type EnrolmentsApi } from '@/api/enrolments';

type Lesson = CourseOutlineDto['units'][number]['subunits'][number]['lessons'][number];
type Quiz = Awaited<ReturnType<EnrolmentsApi['progress']>>['quizzes'][number];
type Step = 'done' | 'part' | 'todo';

const lessonStep = (lesson: Lesson): Step =>
  lesson.status === 'COMPLETED' ? 'done' : lesson.status === 'IN_PROGRESS' ? 'part' : 'todo';

/** The lesson to watch next: the last one opened, else the first one not done. */
function nextLesson(outline: CourseOutlineDto): Lesson | null {
  const lessons = outlineLessons(outline);
  const open = lessons.filter((lesson) => lesson.status !== 'COMPLETED');
  if (open.length === 0) return null;
  const current = lessons.find((lesson) => lesson.id === outline.currentLessonId);
  if (current && current.status !== 'COMPLETED') return current;
  const from = current ? lessons.indexOf(current) : -1;
  return lessons.slice(from + 1).find((lesson) => lesson.status !== 'COMPLETED') ?? open[0] ?? null;
}

/** Course progress (S-DASH-02, 03, 04, S-QZ-11, S-RAT-01). */
export function CourseProgress({ courseId }: { courseId: string }) {
  const t = useTranslations('courseProgress');
  const tp = useTranslations('player');
  const tc = useTranslations('common');
  const format = useFormatter();
  const shortDuration = useShortDuration();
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
  const outline = useCourseOutline(courseId);

  if (progress.isPending) {
    return (
      <div className="flex flex-col gap-8" role="status" aria-label={tc('loading')}>
        <Skeleton className="h-16 w-1/2" />
        <Skeleton className="h-47 w-full rounded-card" />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18.75rem]">
          <Skeleton className="h-72 w-full rounded-card" />
          <Skeleton className="h-56 w-full rounded-card" />
        </div>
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
  const lessons = outline.data ? outlineLessons(outline.data) : [];
  const secondsLeft = lessons
    .filter((lesson) => lesson.status !== 'COMPLETED')
    .reduce(
      (sum, lesson) =>
        sum +
        Math.max(
          0,
          (lesson.durationSeconds ?? 0) -
            (lesson.status === 'IN_PROGRESS' ? lesson.resumePositionSeconds : 0),
        ),
      0,
    );
  const next = outline.data ? nextLesson(outline.data) : null;
  const lessonsDone = data.lessonsTotal > 0 && data.lessonsCompleted === data.lessonsTotal;
  const quizzesDone = data.requiredQuizzesPassed >= data.requiredQuizzesTotal;
  const requiredQuiz =
    data.requiredQuizzesTotal > 0 ? data.quizzes.find((quiz) => quiz.isRequired) : undefined;
  const bestRequired = data.quizzes
    .filter((quiz) => quiz.isRequired && quiz.bestScorePercent !== null)
    .map((quiz) => Math.round(quiz.bestScorePercent ?? 0));

  // The one next thing to do: a lesson, else the quiz that is still needed.
  const quizNext = !next && requiredQuiz && !quizzesDone ? requiredQuiz : undefined;
  const nextFacts = next
    ? [
        next.durationSeconds ? shortDuration(next.durationSeconds) : null,
        next.status === 'IN_PROGRESS' && next.resumePositionSeconds > 0
          ? t('stoppedAt', { time: clockTime(next.resumePositionSeconds) })
          : null,
      ].filter(Boolean)
    : [];

  return (
    <>
      <PageHeader
        back={{ href: routes.myCourses, label: t('backToMyCourses') }}
        title={data.title}
        description={t('meta', {
          units: data.units.length,
          lessons: data.lessonsTotal,
          quizzes: data.quizzes.length,
        })}
      />

      {completed ? (
        <div className="flex flex-col gap-5 lg:flex-row">
          <section className="flex flex-1 flex-col justify-center gap-1.5 rounded-card bg-highlight p-6 md:p-7">
            <h2 className="text-2xl leading-tight font-semibold tracking-[-0.025em] md:text-[1.75rem]">
              {t('completedTitle')}
            </h2>
            <p className="text-ui">
              {[
                data.completedAt
                  ? t('completedText', {
                      date: format.dateTime(new Date(data.completedAt), { dateStyle: 'long' }),
                    })
                  : null,
                bestRequired.length > 0
                  ? t('completedQuiz', { score: Math.max(...bestRequired) })
                  : null,
                t('completedWatch'),
              ]
                .filter(Boolean)
                .join(' ')}
            </p>
            <Button asChild className="mt-3 self-start">
              <Link href={routes.learn(courseId)}>{t('watchAgain')}</Link>
            </Button>
          </section>
          <ReviewPrompt courseId={courseId} variant="card" className="lg:w-88" />
        </div>
      ) : (
        <section
          aria-label={t('title')}
          className="grid items-center gap-x-12 gap-y-6 rounded-card bg-highlight p-5 md:grid-cols-2 md:p-7"
        >
          <div className="flex flex-col gap-3">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span
                className="text-5xl leading-none font-semibold tracking-[-0.045em] md:text-[4rem]"
                data-numeric
              >
                {percent}%
              </span>
              <span className="text-ui">
                {t('lessons', { completed: data.lessonsCompleted, total: data.lessonsTotal })}
              </span>
            </p>
            <ProgressBar
              value={percent}
              label={t('ringLabel', { percent })}
              className="h-2 bg-text/20"
            />
            {secondsLeft > 0 ? (
              <p className="text-sm">{t('videoLeft', { time: shortDuration(secondsLeft) })}</p>
            ) : null}
          </div>
          <div className="flex flex-col gap-0.5">
            {next || quizNext ? (
              <>
                <p className="text-sm">{next ? t('nextLesson') : t('nextQuiz')}</p>
                <p className="text-xl leading-snug font-semibold tracking-[-0.02em] md:text-[1.375rem]">
                  {next?.title ?? quizNext?.title}
                </p>
              </>
            ) : null}
            {nextFacts.length > 0 ? <p className="text-sm">{nextFacts.join(', ')}</p> : null}
            <Button asChild className="mt-3 w-full sm:w-auto sm:self-start">
              {quizNext ? (
                <Link href={routes.quiz(courseId, quizNext.quizId)}>{t('takeQuiz')}</Link>
              ) : (
                <Link href={next ? routes.lesson(courseId, next.id) : routes.learn(courseId)}>
                  <Play aria-hidden="true" className="size-4" fill="currentColor" />
                  {t('continue')}
                </Link>
              )}
            </Button>
          </div>
        </section>
      )}

      <div className="grid items-start gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1fr)_18.75rem]">
        <div className="flex min-w-0 flex-col gap-10">
          {data.units.length > 0 ? (
            <Section id="units-title" title={t('contentTitle')} className="gap-4">
              <UnitList
                courseId={courseId}
                units={data.units}
                outline={outline.data}
                nextId={completed ? null : (next?.id ?? null)}
              />
            </Section>
          ) : null}

          <Section id="quizzes-title" title={t('quizzesTitle')} className="gap-4">
            {data.quizzes.length === 0 ? (
              <p className="text-ui text-text-muted">{t('noQuizzes')}</p>
            ) : (
              <ul className={rowsBox}>
                {data.quizzes.map((quiz) => (
                  <QuizRow key={quiz.quizId} courseId={courseId} quiz={quiz} />
                ))}
              </ul>
            )}
          </Section>
        </div>

        <aside className="flex min-w-0 flex-col gap-9">
          {!completed ? (
            <FinishSteps
              lessonsLeft={data.lessonsTotal - data.lessonsCompleted}
              lessonsDone={lessonsDone}
              started={data.lessonsCompleted > 0}
              requiredPassed={data.requiredQuizzesPassed}
              requiredTotal={data.requiredQuizzesTotal}
              bestRequired={bestRequired}
            />
          ) : null}
          <WeakAreas courseId={courseId} weak={weak} />
        </aside>
      </div>
    </>
  );
}

function QuizRow({ courseId, quiz }: { courseId: string; quiz: Quiz }) {
  const t = useTranslations('courseProgress');
  const score = quiz.bestScorePercent === null ? null : Math.round(quiz.bestScorePercent);
  const state = {
    PASSED: {
      tone: 'success',
      text: t('quizPassed', { score: score ?? 0 }),
      action: t('openQuiz'),
    },
    FAILED: {
      tone: 'warning',
      text: t('quizFailed', { score: score ?? 0 }),
      action: t('tryAgain'),
    },
    IN_PROGRESS: { tone: 'ink', text: t('quizInProgress'), action: t('continueQuiz') },
    NOT_ATTEMPTED: { tone: 'neutral', text: t('notAttempted'), action: t('startQuiz') },
  } as const;
  const { tone, text, action } = state[quiz.status];
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3.5">
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-ui font-semibold">{quiz.title}</p>
        <p className="text-sm text-text-muted">
          {[
            quiz.isRequired ? t('requiredShort') : t('practiceShort'),
            t('questionCount', { count: quiz.questionCount }),
            quiz.attemptCount > 1 ? t('attempts', { count: quiz.attemptCount }) : null,
          ]
            .filter(Boolean)
            .join(', ')}
        </p>
      </div>
      <StatusDot tone={tone} className="flex-1 sm:flex-none">
        {text}
      </StatusDot>
      <Button asChild variant="outline">
        <Link href={routes.quiz(courseId, quiz.quizId)}>
          {action}
          <span className="sr-only">: {quiz.title}</span>
        </Link>
      </Button>
    </li>
  );
}

function UnitList({
  courseId,
  units,
  outline,
  nextId,
}: {
  courseId: string;
  units: { id: string; title: string; lessonsCompleted: number; lessonsTotal: number }[];
  outline: CourseOutlineDto | undefined;
  nextId: string | null;
}) {
  const t = useTranslations('courseProgress');
  const tc = useTranslations('course');
  // Open the unit with the next lesson.
  const openUnit = outline?.units.find((unit) =>
    unit.subunits.some((subunit) => subunit.lessons.some((lesson) => lesson.id === nextId)),
  )?.id;

  return (
    <Accordion
      // The lessons come in a second answer: start again once they are here.
      key={outline ? 'ready' : 'waiting'}
      type="multiple"
      defaultValue={openUnit ? [openUnit] : []}
      className="overflow-hidden rounded-card border border-border bg-surface"
    >
      {units.map((unit, position) => {
        const percent = unit.lessonsTotal ? (unit.lessonsCompleted / unit.lessonsTotal) * 100 : 0;
        const unitLessons =
          outline?.units
            .find((item) => item.id === unit.id)
            ?.subunits.flatMap((subunit) => subunit.lessons) ?? [];
        return (
          <AccordionItem key={unit.id} value={unit.id}>
            <AccordionTrigger
              disabled={unitLessons.length === 0}
              className="min-h-18 gap-4 px-5 py-3 focus-visible:-outline-offset-2"
            >
              <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-5 gap-y-2">
                <span className="flex min-w-0 flex-1 basis-52 flex-col">
                  <span className="text-ui font-semibold">
                    {tc('unitTitle', { number: position + 1, title: unit.title })}
                  </span>
                  <span className="text-sm font-normal text-text-muted">
                    {t('lessons', { completed: unit.lessonsCompleted, total: unit.lessonsTotal })}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="h-1.5 w-full overflow-hidden rounded-full bg-track sm:w-45"
                >
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${String(percent)}%` }}
                  />
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="px-2 pb-2">
              <ul>
                {unitLessons.map((lesson) => {
                  const isNext = lesson.id === nextId;
                  return (
                    <li key={lesson.id}>
                      <Link
                        href={routes.lesson(courseId, lesson.id)}
                        className={cn(
                          'flex min-h-11 items-center gap-3 rounded-control px-3 py-2 text-sm hover:bg-surface-muted focus-visible:-outline-offset-2',
                          isNext && 'bg-surface-muted font-semibold',
                        )}
                      >
                        <StatusMark state={lessonStep(lesson)} />
                        <span className="min-w-0 flex-1">
                          {lesson.title}
                          <span className="sr-only">, {t(`lessonState.${lesson.status}`)}</span>
                        </span>
                        {isNext ? (
                          <span className="shrink-0 font-medium">{t('upNextTag')}</span>
                        ) : null}
                        {lesson.durationSeconds ? (
                          <span className="shrink-0 font-mono text-[0.8125rem] font-normal text-text-muted">
                            {clockTime(lesson.durationSeconds)}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}

const sideTitle = 'scroll-mt-24 text-[1.0625rem] leading-snug font-semibold';
const sideList = 'divide-y divide-border border-y border-border';

function FinishSteps({
  lessonsLeft,
  lessonsDone,
  started,
  requiredPassed,
  requiredTotal,
  bestRequired,
}: {
  lessonsLeft: number;
  lessonsDone: boolean;
  started: boolean;
  requiredPassed: number;
  requiredTotal: number;
  bestRequired: number[];
}) {
  const t = useTranslations('courseProgress');
  const quizzesDone = requiredPassed >= requiredTotal;
  const steps: { state: Step; title: string; sub: string }[] = [
    {
      state: lessonsDone ? 'done' : started ? 'part' : 'todo',
      title: t('stepLessons'),
      sub: lessonsDone ? t('stepLessonsDone') : t('lessonsLeft', { count: lessonsLeft }),
    },
  ];
  if (requiredTotal > 0) {
    steps.push({
      state: quizzesDone ? 'done' : requiredPassed > 0 ? 'part' : 'todo',
      title: t('stepQuiz', { count: requiredTotal }),
      sub:
        quizzesDone && bestRequired.length > 0
          ? t('stepQuizDone', { score: Math.max(...bestRequired) })
          : t('requiredQuizzes', { passed: requiredPassed, total: requiredTotal }),
    });
  }
  steps.push({ state: 'todo', title: t('stepRate'), sub: t('stepRateText') });

  return (
    <section aria-labelledby="finish-title" className="flex flex-col gap-3">
      <h2 id="finish-title" className={sideTitle}>
        {t('finishTitle')}
      </h2>
      <ol className={sideList}>
        {steps.map((step) => (
          <li key={step.title} className="flex items-start gap-3 py-3">
            <StatusMark state={step.state} className="mt-px" />
            <span className="flex flex-col">
              <span className="text-ui leading-snug font-semibold">{step.title}</span>
              <span className="text-sm text-text-muted">{step.sub}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function WeakAreas({
  courseId,
  weak,
}: {
  courseId: string;
  weak: UseQueryResult<WeakAreasDto, unknown>;
}) {
  const t = useTranslations('courseProgress');
  const locale = useLocale();
  return (
    <section aria-labelledby="weak-title" className="flex flex-col gap-3">
      <h2 id="weak-title" className={sideTitle}>
        {t('weakTitle')}
      </h2>
      {weak.isPending ? (
        <Skeleton className="h-20 w-full rounded-control" />
      ) : !weak.data || weak.data.submittedAttempts === 0 ? (
        <p className="text-sm text-text-muted">{t('weakNoAttempts')}</p>
      ) : weak.data.areas.length === 0 ? (
        <p className="text-sm text-text-muted">{t('weakNone')}</p>
      ) : (
        <ul className={sideList}>
          {weak.data.areas.map((area) => (
            <li key={area.subunitId} className="flex flex-col gap-0.5 pt-3 pb-1.5">
              <p className="flex items-baseline justify-between gap-3">
                <span className="text-ui leading-snug font-semibold">
                  {area.syllabusSubunit
                    ? `${area.syllabusSubunit.code} ${syllabusTitle(area.syllabusSubunit, locale)}`
                    : area.subunitTitle}
                </span>
                <span className="shrink-0 text-sm text-text-muted">
                  {t('weakCount', { count: area.wrongAnswerCount })}
                </span>
              </p>
              <ul>
                {area.lessons.map((lesson) => (
                  <li key={lesson.id}>
                    <Link
                      href={routes.lesson(courseId, lesson.id)}
                      className="inline-flex min-h-11 items-center gap-2.5 text-sm underline underline-offset-4 hover:no-underline"
                    >
                      <Play aria-hidden="true" className="size-3.5 shrink-0" />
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
  );
}
