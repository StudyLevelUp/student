'use client';

import { isApiError } from '@/api/core';
import type { CourseOutlineDto, WeakAreasDto } from '@/api/enrolments';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/ui/components/accordion';
import { ProgressRing } from '@/ui/components/progress-ring';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleCheck,
  CircleDashed,
  ClipboardCheck,
  Flag,
  PlayCircle,
  Trophy,
} from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ReviewPrompt } from '@/components/review/review-dialog';
import { useShortDuration } from '@/components/learn/player-outline';
import { noRetryOnApiError, useCourseOutline } from '@/components/quiz/quiz-queries';
import { clockTime, outlineLessons } from '@/lib/player';
import { syllabusTitle } from '@/shared/lib/format';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useEnrolmentsApi } from '@/api/enrolments';

type Lesson = CourseOutlineDto['units'][number]['subunits'][number]['lessons'][number];
type Step = 'done' | 'part' | 'todo';

function StatusIcon({ state, className }: { state: Step; className?: string }) {
  if (state === 'done') {
    return (
      <CircleCheck aria-hidden="true" className={cn('size-5 shrink-0 text-success', className)} />
    );
  }
  if (state === 'part') {
    return (
      <CircleDashed aria-hidden="true" className={cn('size-5 shrink-0 text-primary', className)} />
    );
  }
  return (
    <Circle aria-hidden="true" className={cn('size-5 shrink-0 text-border-strong', className)} />
  );
}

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

function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-card border border-border bg-surface shadow-soft',
        className,
      )}
    >
      {children}
    </section>
  );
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

  const back = (
    <Link
      href={routes.myCourses}
      className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-text hover:text-primary"
    >
      <ChevronLeft aria-hidden="true" className="size-4" />
      {t('backToMyCourses')}
    </Link>
  );

  if (progress.isPending) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label={tc('loading')}>
        <Skeleton className="h-9 w-1/2" />
        <Skeleton className="h-44 w-full rounded-card" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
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
  const nextUnit = next
    ? outline.data?.units.find((unit) =>
        unit.subunits.some((subunit) => subunit.lessons.some((lesson) => lesson.id === next.id)),
      )
    : undefined;
  const weakCount = weak.data?.areas.length ?? 0;
  const lessonsDone = data.lessonsTotal > 0 && data.lessonsCompleted === data.lessonsTotal;
  const quizzesDone = data.requiredQuizzesPassed >= data.requiredQuizzesTotal;
  const requiredQuiz =
    data.requiredQuizzesTotal > 0 ? data.quizzes.find((quiz) => quiz.isRequired) : undefined;
  const lessonTitle = (id: string | null | undefined) =>
    id ? lessons.find((lesson) => lesson.id === id)?.title : undefined;
  const bestRequired = data.quizzes
    .filter((quiz) => quiz.isRequired && quiz.bestScorePercent !== null)
    .map((quiz) => Math.round(quiz.bestScorePercent ?? 0));

  return (
    <div className="flex flex-col gap-5">
      {back}
      <header className="flex flex-col gap-1">
        <p className="text-sm text-text-muted">{t('title')}</p>
        <h1 className="text-2xl leading-snug font-bold text-balance md:text-3xl">{data.title}</h1>
        <p className="text-sm text-text-muted">
          {t('meta', {
            units: data.units.length,
            lessons: data.lessonsTotal,
            quizzes: data.quizzes.length,
          })}
        </p>
      </header>

      {completed ? (
        <section className="flex flex-col gap-5 rounded-card border border-accent/30 bg-gradient-to-br from-accent-soft to-surface to-70% p-5 md:flex-row md:items-center md:gap-7 md:p-7">
          <ProgressRing
            value={100}
            tone="accent"
            size={140}
            label={t('ringLabel', { percent: 100 })}
          >
            <Trophy aria-hidden="true" className="size-10 text-accent-dark" />
          </ProgressRing>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="text-xs font-semibold tracking-[0.08em] text-accent-dark uppercase">
              {t('completedEyebrow')}
              {data.completedAt
                ? ` · ${format.dateTime(new Date(data.completedAt), { dateStyle: 'medium' })}`
                : ''}
            </p>
            <h2 className="text-xl font-bold md:text-2xl">{t('completedTitle')}</h2>
            <p className="text-text-muted">
              {t('lessons', { completed: data.lessonsCompleted, total: data.lessonsTotal })}
              {bestRequired.length > 0
                ? ` · ${t('completedQuiz', { score: Math.max(...bestRequired) })}`
                : ''}
              {' · '}
              {t('completedWatch')}
            </p>
          </div>
          <ReviewPrompt courseId={courseId} variant="card" className="md:w-72 md:shrink-0" />
        </section>
      ) : (
        <Card className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:gap-7 md:p-6">
          <div className="flex flex-1 items-center gap-5 md:gap-6">
            <ProgressRing
              value={percent}
              label={t('ringLabel', { percent })}
              size={120}
              className="shrink-0"
            >
              <span className="text-3xl font-bold tabular-nums">{percent}%</span>
              <span className="text-xs text-text-muted">{t('done')}</span>
            </ProgressRing>
            <div className="flex min-w-0 flex-col gap-2.5">
              <div>
                <p className="text-lg font-semibold">
                  {t('lessons', { completed: data.lessonsCompleted, total: data.lessonsTotal })}
                </p>
                {secondsLeft > 0 ? (
                  <p className="text-sm text-text-muted">
                    {t('videoLeft', { time: shortDuration(secondsLeft) })}
                  </p>
                ) : null}
              </div>
              <ul className="flex flex-col gap-1.5 text-sm">
                {data.requiredQuizzesTotal > 0 ? (
                  <li className="flex items-center gap-2">
                    {quizzesDone ? (
                      <CircleCheck aria-hidden="true" className="size-4 text-success" />
                    ) : (
                      <ClipboardCheck aria-hidden="true" className="size-4 text-primary" />
                    )}
                    {t('requiredQuizzes', {
                      passed: data.requiredQuizzesPassed,
                      total: data.requiredQuizzesTotal,
                    })}
                  </li>
                ) : null}
                {weakCount > 0 ? (
                  <li className="flex items-center gap-2">
                    <Flag aria-hidden="true" className="size-4 text-warning" />
                    <a href="#weak-title" className="hover:underline">
                      {t('topicsToRevise', { count: weakCount })}
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-control bg-surface-muted p-4 md:w-80 md:shrink-0">
            <p className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
              {t('upNext')}
            </p>
            {next ? (
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-14 shrink-0 items-center justify-center rounded-control bg-stage text-white"
                >
                  <PlayCircle className="size-5" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="line-clamp-2 font-semibold">{next.title}</span>
                  <span className="text-sm text-text-muted">
                    {[
                      nextUnit?.title,
                      next.durationSeconds ? shortDuration(next.durationSeconds) : null,
                      next.status === 'IN_PROGRESS' && next.resumePositionSeconds > 0
                        ? t('stoppedAt', { time: clockTime(next.resumePositionSeconds) })
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
              </div>
            ) : requiredQuiz && !quizzesDone ? (
              <p className="flex items-center gap-2 font-semibold">
                <ClipboardCheck aria-hidden="true" className="size-5 text-primary" />
                {requiredQuiz.title}
              </p>
            ) : null}
            {!next && requiredQuiz && !quizzesDone ? (
              <Button asChild fullWidth>
                <Link href={routes.quiz(courseId, requiredQuiz.quizId)}>
                  <ClipboardCheck aria-hidden="true" className="size-5" />
                  {t('takeQuiz')}
                </Link>
              </Button>
            ) : (
              <Button asChild fullWidth>
                <Link href={next ? routes.lesson(courseId, next.id) : routes.learn(courseId)}>
                  <PlayCircle aria-hidden="true" className="size-5" />
                  {t('continue')}
                </Link>
              </Button>
            )}
          </div>
        </Card>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-6">
        <div className="flex min-w-0 flex-col gap-5">
          {!completed ? (
            <div className="lg:hidden">
              <FinishCard
                lessonsDone={lessonsDone}
                lessonsCompleted={data.lessonsCompleted}
                lessonsTotal={data.lessonsTotal}
                secondsLeft={secondsLeft}
                requiredPassed={data.requiredQuizzesPassed}
                requiredTotal={data.requiredQuizzesTotal}
                bestRequired={bestRequired}
              />
            </div>
          ) : null}

          {data.units.length > 0 ? (
            <Card>
              <div className="flex items-baseline justify-between gap-3 px-4 pt-4 pb-3 md:px-5">
                <h2 id="units-title" className="text-lg font-semibold">
                  {t('contentTitle')}
                </h2>
                <p className="text-sm text-text-muted">
                  {t('unitsLessons', { units: data.units.length, lessons: data.lessonsTotal })}
                </p>
              </div>
              <UnitList
                courseId={courseId}
                units={data.units}
                outline={outline.data}
                nextId={next?.id ?? null}
              />
            </Card>
          ) : null}

          <Card>
            <h2 id="quizzes-title" className="px-4 pt-4 pb-1 text-lg font-semibold md:px-5">
              {t('quizzesTitle')}
            </h2>
            {data.quizzes.length === 0 ? (
              <p className="px-4 pb-4 text-text-muted md:px-5">{t('noQuizzes')}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {data.quizzes.map((quiz) => {
                  const after = lessonTitle(quiz.lessonId);
                  return (
                    <li key={quiz.quizId}>
                      <Link
                        href={routes.quiz(courseId, quiz.quizId)}
                        className="group flex items-center gap-3.5 px-4 py-3.5 transition-colors duration-150 ease-calm hover:bg-surface-muted/60 md:px-5"
                      >
                        <span
                          aria-hidden="true"
                          className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary"
                        >
                          <ClipboardCheck className="size-5" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="font-semibold">{quiz.title}</span>
                          <span className="text-sm text-text-muted">
                            {[
                              quiz.isRequired ? t('requiredShort') : t('practiceShort'),
                              after ? t('afterLesson', { title: after }) : null,
                              t('questionCount', { count: quiz.questionCount }),
                              quiz.attemptCount > 0
                                ? t('attempts', { count: quiz.attemptCount })
                                : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                          <QuizBadge status={quiz.status} className="mt-1 self-start sm:hidden" />
                        </span>
                        {quiz.bestScorePercent !== null ? (
                          <span className="flex flex-col items-end leading-tight">
                            <span className="text-xs text-text-muted">{t('bestLabel')}</span>
                            <span className="font-semibold tabular-nums">
                              {Math.round(quiz.bestScorePercent)}%
                            </span>
                          </span>
                        ) : null}
                        <QuizBadge status={quiz.status} className="hidden sm:inline-flex" />
                        <ChevronRight
                          aria-hidden="true"
                          className="size-5 shrink-0 text-text-muted transition-transform duration-150 ease-calm group-hover:translate-x-0.5"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-5 lg:sticky lg:top-20">
          {!completed ? (
            <div className="hidden lg:block">
              <FinishCard
                lessonsDone={lessonsDone}
                lessonsCompleted={data.lessonsCompleted}
                lessonsTotal={data.lessonsTotal}
                secondsLeft={secondsLeft}
                requiredPassed={data.requiredQuizzesPassed}
                requiredTotal={data.requiredQuizzesTotal}
                bestRequired={bestRequired}
              />
            </div>
          ) : null}
          <WeakAreas courseId={courseId} weak={weak} />
        </div>
      </div>
    </div>
  );
}

function QuizBadge({
  status,
  className,
}: {
  status: 'NOT_ATTEMPTED' | 'IN_PROGRESS' | 'PASSED' | 'FAILED';
  className?: string;
}) {
  const tp = useTranslations('player');
  return (
    <Badge
      tone={
        status === 'PASSED'
          ? 'success'
          : status === 'FAILED'
            ? 'warning'
            : status === 'IN_PROGRESS'
              ? 'primary'
              : 'neutral'
      }
      className={cn('shrink-0 text-xs', className)}
    >
      {tp(`quizStatus.${status}`)}
    </Badge>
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
  const tp = useTranslations('player');
  const locale = useLocale();
  const shortDuration = useShortDuration();
  // Open the unit with the next lesson.
  const openUnit = outline?.units.find((unit) =>
    unit.subunits.some((subunit) => subunit.lessons.some((lesson) => lesson.id === nextId)),
  )?.id;

  return (
    <Accordion
      type="multiple"
      defaultValue={openUnit ? [openUnit] : []}
      className="border-t border-border"
    >
      {units.map((unit, position) => {
        const full = unit.lessonsTotal > 0 && unit.lessonsCompleted === unit.lessonsTotal;
        const pct = unit.lessonsTotal ? (unit.lessonsCompleted / unit.lessonsTotal) * 100 : 0;
        const detail = outline?.units.find((item) => item.id === unit.id);
        const unitLessons = detail?.subunits.flatMap((subunit) => subunit.lessons) ?? [];
        return (
          <AccordionItem key={unit.id} value={unit.id}>
            <AccordionTrigger
              disabled={unitLessons.length === 0}
              className="gap-4 px-4 py-3.5 hover:text-text md:px-5"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-control text-xs font-semibold',
                  full ? 'bg-success-soft text-success' : 'bg-surface-muted text-text-muted',
                )}
              >
                {full ? (
                  <CircleCheck className="size-5" />
                ) : (
                  (detail?.syllabusUnit?.code ?? String(position + 1))
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="flex min-w-0 flex-col">
                    {detail?.syllabusUnit ? (
                      <span className="text-[0.6875rem] font-semibold tracking-wider text-text-muted uppercase">
                        {tp('unitLabel', {
                          code: detail.syllabusUnit.code,
                          name: syllabusTitle(detail.syllabusUnit, locale),
                        })}
                      </span>
                    ) : null}
                    <span className="font-semibold">{unit.title}</span>
                  </span>
                  <span className="shrink-0 text-sm font-normal whitespace-nowrap text-text-muted">
                    {t('lessons', { completed: unit.lessonsCompleted, total: unit.lessonsTotal })}
                  </span>
                </span>
                <span className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                  <span
                    className={cn('block h-full rounded-full', full ? 'bg-success' : 'bg-primary')}
                    style={{ width: `${String(pct)}%` }}
                  />
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="px-2 pb-3 md:pl-16">
              <ul className="flex flex-col gap-0.5">
                {unitLessons.map((lesson) => {
                  const isNext = lesson.id === nextId;
                  return (
                    <li key={lesson.id}>
                      <Link
                        href={routes.lesson(courseId, lesson.id)}
                        className={cn(
                          'flex min-h-11 items-center gap-3 rounded-control px-3 py-2 text-sm transition-colors duration-150 ease-calm',
                          isNext ? 'bg-primary-soft font-semibold' : 'hover:bg-surface-muted',
                        )}
                      >
                        <StatusIcon state={lessonStep(lesson)} className="size-[1.125rem]" />
                        <span className="min-w-0 flex-1">{lesson.title}</span>
                        {isNext ? (
                          <span className="shrink-0 rounded-full border border-primary/25 bg-surface px-2 py-0.5 text-xs font-semibold text-primary">
                            {t('upNextTag')}
                          </span>
                        ) : null}
                        {lesson.durationSeconds ? (
                          <span className="shrink-0 text-xs font-normal text-text-muted tabular-nums">
                            {shortDuration(lesson.durationSeconds)}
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

function FinishCard({
  lessonsDone,
  lessonsCompleted,
  lessonsTotal,
  secondsLeft,
  requiredPassed,
  requiredTotal,
  bestRequired,
}: {
  lessonsDone: boolean;
  lessonsCompleted: number;
  lessonsTotal: number;
  secondsLeft: number;
  requiredPassed: number;
  requiredTotal: number;
  bestRequired: number[];
}) {
  const t = useTranslations('courseProgress');
  const shortDuration = useShortDuration();
  const quizzesDone = requiredPassed >= requiredTotal;
  const steps: { state: Step; title: string; sub: string }[] = [
    {
      state: lessonsDone ? 'done' : lessonsCompleted > 0 ? 'part' : 'todo',
      title: t('stepLessons'),
      sub: lessonsDone
        ? t('stepLessonsDone')
        : [
            t('doneOf', { completed: lessonsCompleted, total: lessonsTotal }),
            secondsLeft > 0 ? t('aboutLeft', { time: shortDuration(secondsLeft) }) : null,
          ]
            .filter(Boolean)
            .join(' · '),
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
    <Card className="p-5">
      <h2 className="mb-4 font-semibold">{t('finishTitle')}</h2>
      <ol className="flex flex-col gap-4">
        {steps.map((step) => (
          <li key={step.title} className="flex items-start gap-3">
            <StatusIcon state={step.state} className="mt-0.5" />
            <span className="flex flex-col">
              <span
                className={cn(
                  'text-sm font-semibold',
                  step.state === 'done' && 'font-medium text-text-muted line-through',
                )}
              >
                {step.title}
              </span>
              <span className="text-sm text-text-muted">{step.sub}</span>
            </span>
          </li>
        ))}
      </ol>
    </Card>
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
    <Card className="p-5 pb-1.5">
      <h2 id="weak-title" className="scroll-mt-24 font-semibold">
        {t('weakTitle')}
      </h2>
      {weak.data && weak.data.submittedAttempts > 0 && weak.data.areas.length > 0 ? (
        <p className="text-sm text-text-muted">{t('weakIntro')}</p>
      ) : null}
      {weak.isPending ? (
        <Skeleton className="my-3 h-20 w-full rounded-control" />
      ) : !weak.data || weak.data.submittedAttempts === 0 ? (
        <p className="py-3 text-sm text-text-muted">{t('weakNoAttempts')}</p>
      ) : weak.data.areas.length === 0 ? (
        <p className="flex items-center gap-2 py-3 text-sm text-text-muted">
          <CircleCheck aria-hidden="true" className="size-4 text-success" />
          {t('weakNone')}
        </p>
      ) : (
        <ul className="mt-2 flex flex-col divide-y divide-border border-t border-border">
          {weak.data.areas.map((area) => (
            <li key={area.subunitId} className="flex flex-col gap-1 py-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-text-muted">{area.unitTitle}</p>
                  <p className="text-sm font-semibold">
                    {area.syllabusSubunit
                      ? `${area.syllabusSubunit.code} · ${syllabusTitle(area.syllabusSubunit, locale)}`
                      : area.subunitTitle}
                  </p>
                </div>
                <Badge tone="warning" className="shrink-0 text-xs">
                  {t('weakCount', { count: area.wrongAnswerCount })}
                </Badge>
              </div>
              <ul className="flex flex-col">
                {area.lessons.map((lesson) => (
                  <li key={lesson.id}>
                    <Link
                      href={routes.lesson(courseId, lesson.id)}
                      className="inline-flex min-h-9 items-center gap-2 text-sm font-medium text-primary hover:underline"
                    >
                      <PlayCircle aria-hidden="true" className="size-4 shrink-0" />
                      {lesson.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
