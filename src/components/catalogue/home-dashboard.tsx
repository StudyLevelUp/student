'use client';

import type { SubjectDto } from '@/api/catalog';
import type { MyCourseDto } from '@/api/enrolments';
import { useEnrolmentsApi } from '@/api/enrolments';
import { queryKeys } from '@/api/query-keys';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { ProgressBar } from '@/ui/components/progress-bar';
import { Skeleton } from '@/ui/components/skeleton';
import { cn } from '@/ui/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, PlayCircle, Target } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { noRetryOnApiError } from '@/components/quiz/quiz-queries';
import { catalogueHref } from '@/lib/catalogue-params';
import { routes } from '@/lib/routes';
import { subjectName, syllabusTitle } from '@/shared/lib/format';
import { subjectVisual } from '@/shared/lib/subject-visual';
import { ContinueLearning } from './continue-learning';
import { useContinueLearning, useMyCourses } from './home-queries';
import { StudyWeek } from './study-week';

const PREVIEW_COURSES = 3;
const REVISE_AREAS = 3;

function CourseTile({ item }: { item: MyCourseDto }) {
  const t = useTranslations('myCourses');
  const { course } = item;
  const visual = subjectVisual(course.subject.code);
  const Icon = visual.icon;
  const tone =
    item.status === 'COMPLETED' ? 'success' : item.status === 'IN_PROGRESS' ? 'primary' : 'neutral';
  return (
    <li className="group relative flex flex-col gap-4 rounded-card border border-border bg-surface p-4 transition-[box-shadow,border-color] duration-200 ease-calm hover:border-border-strong hover:shadow-raised">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-control text-white',
            visual.className,
          )}
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 leading-snug font-semibold">
            <Link
              href={routes.learn(course.id)}
              className="group-hover:text-primary-hover after:absolute after:inset-0 after:rounded-card after:content-['']"
            >
              {course.title}
            </Link>
          </h3>
          <p className="truncate text-sm text-text-muted">{course.tutor.displayName}</p>
        </div>
        <Badge tone={tone} className="shrink-0 text-xs">
          {t(`status.${item.status}`)}
        </Badge>
      </div>
      <div className="mt-auto flex items-center gap-3">
        <ProgressBar
          value={item.progressPercent}
          label={t('progressLabel', { title: course.title })}
          className={item.status === 'COMPLETED' ? '[&>div]:bg-success' : undefined}
        />
        <span className="text-sm whitespace-nowrap text-text-muted" data-numeric>
          {t('progress', { completed: item.lessonsCompleted, total: item.lessonsTotal })}
        </span>
      </div>
    </li>
  );
}

function MyCoursesPreview({ items }: { items: MyCourseDto[] }) {
  const t = useTranslations('home');
  return (
    <section aria-labelledby="home-my-courses" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="home-my-courses" className="text-lg font-semibold md:text-xl">
          {t('myCoursesTitle')}
        </h2>
        <Link
          href={routes.myCourses}
          className="-mr-2 inline-flex min-h-11 items-center gap-1 rounded-control px-2 text-[0.9375rem] font-medium text-primary hover:bg-primary-soft"
        >
          {t('viewAll')}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <ul className="grid gap-3 md:grid-cols-3 md:gap-4">
        {items.slice(0, PREVIEW_COURSES).map((item) => (
          <CourseTile key={item.course.id} item={item} />
        ))}
      </ul>
    </section>
  );
}

/** Weak areas of the course being studied: subunits answered wrongly, with a lesson to rewatch (S-QZ-11). */
function ReviseNext({ courseId, courseTitle }: { courseId: string; courseTitle: string }) {
  const t = useTranslations();
  const locale = useLocale();
  const enrolments = useEnrolmentsApi();
  const query = useQuery({
    queryKey: queryKeys.weakAreas(courseId),
    queryFn: () => enrolments.weakAreas(courseId),
    retry: noRetryOnApiError,
  });
  const areas = query.data?.areas.slice(0, REVISE_AREAS) ?? [];
  if (areas.length === 0) return null;

  return (
    <section aria-labelledby="revise-next" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id="revise-next"
          className="inline-flex items-center gap-2 text-lg font-semibold md:text-xl"
        >
          <Target aria-hidden="true" className="size-5 text-accent-dark" />
          {t('home.revise.title')}
        </h2>
        <p className="text-sm text-text-muted">{t('home.revise.intro', { course: courseTitle })}</p>
      </div>
      <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
        {areas.map((area) => {
          const lesson = area.lessons[0];
          return (
            <li
              key={area.subunitId}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                {area.syllabusSubunit ? (
                  <span
                    className="mt-0.5 inline-flex min-w-12 shrink-0 justify-center rounded-control bg-accent-soft px-2 py-1 text-[0.8125rem] font-semibold text-accent-dark"
                    data-numeric
                  >
                    {area.syllabusSubunit.code}
                  </span>
                ) : null}
                <div className="min-w-0">
                  <p className="font-semibold">
                    {area.syllabusSubunit
                      ? syllabusTitle(area.syllabusSubunit, locale)
                      : area.subunitTitle}
                  </p>
                  <p className="text-sm text-text-muted">
                    {area.unitTitle} ·{' '}
                    {t('courseProgress.weakCount', { count: area.wrongAnswerCount })}
                  </p>
                </div>
              </div>
              {lesson ? (
                <Link
                  href={routes.lesson(courseId, lesson.id)}
                  className="-mx-2 inline-flex min-h-11 max-w-full items-center gap-2 self-start rounded-control px-2 text-[0.9375rem] font-medium text-primary hover:bg-primary-soft sm:max-w-[45%] sm:self-center"
                >
                  <PlayCircle aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">{lesson.title}</span>
                </Link>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Round subject buttons that open the Courses page filtered to that subject. */
export function SubjectStartLinks({
  subjects,
  label,
}: {
  subjects: readonly SubjectDto[];
  label: string;
}) {
  const locale = useLocale();
  if (subjects.length === 0) return null;
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2">
        {subjects.map((subject) => {
          const visual = subjectVisual(subject.code);
          const Icon = visual.icon;
          return (
            <li key={subject.id}>
              <Link
                href={catalogueHref(routes.courses, { subjectId: subject.id })}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-surface py-1.5 pr-4 pl-1.5 text-[0.9375rem] font-medium transition-colors hover:border-border-strong hover:bg-background"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex size-7 items-center justify-center rounded-full text-white',
                    visual.className,
                  )}
                >
                  <Icon className="size-4" />
                </span>
                {subjectName(subject, locale)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** For a student with no courses yet: subjects to start from, and how it works. */
function StartFirstCourse({ subjects }: { subjects: readonly SubjectDto[] }) {
  const t = useTranslations('home.start');
  const steps = [
    { title: t('step1'), text: t('step1Text') },
    { title: t('step2'), text: t('step2Text') },
    { title: t('step3'), text: t('step3Text') },
  ];
  return (
    <section
      aria-labelledby="start-first"
      className="grid gap-6 rounded-card border border-border bg-surface p-5 md:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center lg:gap-10"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h2 id="start-first" className="text-xl font-semibold md:text-[1.375rem]">
            {t('title')}
          </h2>
          <p className="max-w-xl text-text-muted">{t('text')}</p>
        </div>
        <SubjectStartLinks subjects={subjects} label={t('subjects')} />
        <Button asChild variant="outline" className="self-start">
          <Link href={routes.courses}>{t('browse')}</Link>
        </Button>
      </div>
      <ol aria-label={t('steps')} className="grid gap-3 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="flex flex-col gap-1.5 rounded-card bg-background p-4">
            <span
              aria-hidden="true"
              className="mb-1 flex size-7 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white"
            >
              {index + 1}
            </span>
            <p className="font-semibold">{step.title}</p>
            <p className="text-sm text-text-muted">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * The student's part of Home: continue learning with the study week, their
 * courses and what to revise; a first-course guide when they have none yet.
 */
export function HomeDashboard({ subjects }: { subjects: readonly SubjectDto[] }) {
  const courses = useMyCourses();
  const resume = useContinueLearning();

  if (courses.isPending) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Skeleton className="h-72 w-full rounded-card" />
        <Skeleton className="h-72 w-full rounded-card" />
      </div>
    );
  }
  // My Courses failing should not hide the catalogue below: show what loads on its own.
  const items = courses.data ?? [];
  if (courses.isSuccess && items.length === 0) return <StartFirstCourse subjects={subjects} />;

  const item = resume.data;
  const current = item
    ? items.find((course) => course.course.id === item.courseId)
    : items.find((course) => course.status === 'IN_PROGRESS');
  const showResume = resume.isPending || Boolean(item);

  return (
    <div className="flex flex-col gap-10 md:gap-12">
      <div
        className={cn(
          'grid gap-6',
          showResume && 'lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-stretch',
        )}
      >
        {showResume ? <ContinueLearning subject={current?.course.subject} /> : null}
        <StudyWeek />
      </div>
      {items.length > 0 ? <MyCoursesPreview items={items} /> : null}
      {current ? (
        <ReviseNext courseId={current.course.id} courseTitle={current.course.title} />
      ) : null}
    </div>
  );
}
