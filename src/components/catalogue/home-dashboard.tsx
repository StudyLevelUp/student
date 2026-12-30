'use client';

import type { SubjectDto } from '@/api/catalog';
import type { MyCourseDto } from '@/api/enrolments';
import { useEnrolmentsApi } from '@/api/enrolments';
import { queryKeys } from '@/api/query-keys';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { ProgressBar } from '@/ui/components/progress-bar';
import { Skeleton } from '@/ui/components/skeleton';
import { cn } from '@/ui/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { Play } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { noRetryOnApiError } from '@/components/quiz/quiz-queries';
import { catalogueHref } from '@/lib/catalogue-params';
import { routes } from '@/lib/routes';
import { subjectName, syllabusTitle } from '@/shared/lib/format';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { useDayAgo } from '@/lib/use-day-ago';
import { Section } from '@/components/common/section';
import { rowsBox, sectionLink } from '@/components/common/page';
import { ContinueLearning } from './continue-learning';
import { useContinueLearning, useMyCourses } from './home-queries';
import { StudyWeek } from './study-week';

const PREVIEW_COURSES = 3;
const REVISE_AREAS = 3;

function CourseRow({ item }: { item: MyCourseDto }) {
  const t = useTranslations('myCourses');
  const dayAgo = useDayAgo();
  const { course } = item;
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 p-3.5 sm:flex-nowrap sm:pr-5">
      <CourseThumbnail
        url={course.thumbnailUrl}
        subject={course.subject}
        seed={course.id}
        sizes="96px"
        className="w-24 shrink-0 rounded-inner"
      />
      <div className="min-w-0 flex-1 basis-40 sm:flex-[3]">
        <h3 className="line-clamp-2 text-ui leading-snug font-semibold">{course.title}</h3>
        <p className="truncate text-sm text-text-muted">{course.tutor.displayName}</p>
      </div>
      <div className="flex min-w-0 flex-1 basis-44 flex-col gap-2 sm:flex-[2]">
        <div className="flex justify-between gap-3 text-sm">
          <span data-numeric>
            {t('progress', { completed: item.lessonsCompleted, total: item.lessonsTotal })}
          </span>
          <span className="text-text-muted">
            {item.lastActivityAt ? dayAgo(item.lastActivityAt) : t('status.NOT_STARTED')}
          </span>
        </div>
        <ProgressBar
          value={item.progressPercent}
          label={t('progressLabel', { title: course.title })}
        />
      </div>
      <Button asChild variant="outline">
        <Link href={routes.learn(course.id)}>
          {item.status === 'NOT_STARTED' ? t('start') : t('continue')}
          <span className="sr-only">: {course.title}</span>
        </Link>
      </Button>
    </li>
  );
}

function OtherCourses({ items, all }: { items: MyCourseDto[]; all: boolean }) {
  const t = useTranslations('home');
  return (
    <Section
      id="home-my-courses"
      title={all ? t('myCoursesTitle') : t('otherCoursesTitle')}
      className="gap-4"
      actions={
        <Link href={routes.myCourses} className={sectionLink}>
          {t('viewAll')}
        </Link>
      }
    >
      <ul className={rowsBox}>
        {items.slice(0, PREVIEW_COURSES).map((item) => (
          <CourseRow key={item.course.id} item={item} />
        ))}
      </ul>
    </Section>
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
    <Section
      id="revise-next"
      title={t('home.revise.title')}
      description={t('home.revise.intro', { course: courseTitle })}
      className="gap-4"
    >
      <ul className={rowsBox}>
        {areas.map((area) => {
          const lesson = area.lessons[0];
          return (
            <li
              key={area.subunitId}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5"
            >
              {area.syllabusSubunit ? (
                <span className="min-w-8 self-start pt-0.5 font-mono text-sm sm:self-center sm:pt-0">
                  {area.syllabusSubunit.code}
                </span>
              ) : null}
              <div className="min-w-0 flex-1 basis-52">
                <h3 className="text-ui font-semibold">
                  {area.syllabusSubunit
                    ? syllabusTitle(area.syllabusSubunit, locale)
                    : area.subunitTitle}
                </h3>
                <p className="text-sm text-text-muted">
                  {area.unitTitle},{' '}
                  {t('courseProgress.weakCount', { count: area.wrongAnswerCount })}
                </p>
              </div>
              {lesson ? (
                <Link
                  href={routes.lesson(courseId, lesson.id)}
                  className="inline-flex min-h-11 max-w-full items-center gap-2 text-sm font-medium underline underline-offset-4 hover:no-underline sm:max-w-[45%]"
                >
                  <Play aria-hidden="true" className="size-[0.9375rem] shrink-0" />
                  <span className="truncate">{lesson.title}</span>
                </Link>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/** Subject buttons that open the Courses page filtered to that subject. */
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
        {subjects.map((subject) => (
          <li key={subject.id}>
            <Button asChild variant="outline">
              <Link href={catalogueHref(routes.courses, { subjectId: subject.id })}>
                {subjectName(subject, locale)}
              </Link>
            </Button>
          </li>
        ))}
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
      className="grid overflow-hidden rounded-card border border-border bg-surface lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"
    >
      <div className="flex flex-col items-start gap-5 bg-highlight p-5 md:p-6">
        <div className="flex flex-col gap-1.5">
          <h2
            id="start-first"
            className="text-2xl leading-tight font-semibold tracking-[-0.025em] md:text-[1.75rem]"
          >
            {t('title')}
          </h2>
          <p className="max-w-xl text-ui">{t('text')}</p>
        </div>
        <SubjectStartLinks subjects={subjects} label={t('subjects')} />
        <Button asChild>
          <Link href={routes.courses}>{t('browse')}</Link>
        </Button>
      </div>
      <ol aria-label={t('steps')} className="flex flex-col justify-center px-5 py-2 md:px-6">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="flex gap-4 border-t border-border py-3.5 first:border-t-0"
          >
            <span aria-hidden="true" className="w-4 font-mono text-sm leading-6">
              {index + 1}
            </span>
            <div>
              <h3 className="text-ui font-semibold">{step.title}</h3>
              <p className="text-sm text-text-muted">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * The student's part of Home: the lesson to resume beside the study week,
 * their other courses and what to revise; a first-course guide when they have
 * none yet.
 */
export function HomeDashboard({ subjects }: { subjects: readonly SubjectDto[] }) {
  const courses = useMyCourses();
  const resume = useContinueLearning();

  if (courses.isPending) {
    return (
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Skeleton className="h-68 rounded-card" />
        <Skeleton className="h-68 rounded-card" />
      </div>
    );
  }
  // My courses failing should not hide the catalogue below: show what loads on its own.
  const items = courses.data ?? [];
  if (courses.isSuccess && items.length === 0) return <StartFirstCourse subjects={subjects} />;

  const item = resume.data;
  const current = item
    ? items.find((course) => course.course.id === item.courseId)
    : items.find((course) => course.status === 'IN_PROGRESS');
  const showResume = resume.isPending || Boolean(item);
  // The course on the yellow panel is not listed a second time.
  const others = item ? items.filter((course) => course.course.id !== item.courseId) : items;

  return (
    <>
      <div
        className={cn('grid gap-5', showResume && 'lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]')}
      >
        {showResume ? <ContinueLearning course={current} /> : null}
        <StudyWeek />
      </div>
      {others.length > 0 ? <OtherCourses items={others} all={!item} /> : null}
      {current ? (
        <ReviseNext courseId={current.course.id} courseTitle={current.course.title} />
      ) : null}
    </>
  );
}
