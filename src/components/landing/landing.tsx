import type { CourseCardDto } from '@/api/catalog';
import { catalogueHref } from '@/lib/catalogue-params';
import { routes } from '@/lib/routes';
import { getCourse, getCourses, getSubjects } from '@/lib/server-api';
import { valueOr } from '@/lib/settle';
import { subjectName } from '@/shared/lib/format';
import { cn } from '@/ui/lib/utils';
import { getLocale } from 'next-intl/server';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { CourseRail, type RailItem } from './course-rail';
import { ExamPicks } from './exam-picks';
import { Faq } from './faq';
import { FeatureRows } from './feature-rows';
import { JoinSteps } from './join-steps';
import { ClosingBand } from './closing-band';
import { LandingHero } from './landing-hero';
import { column } from './parts';
import { RailCard } from './rail-card';
import { StudentReviews } from './student-reviews';

/** How many of the best-rated courses to look through for a free lesson. */
const FREE_LESSON_TRIES = 6;

/** The best-rated course with a lesson anyone can watch now, or null. */
async function findFreeLesson(courses: readonly CourseCardDto[]): Promise<string | null> {
  const details = await Promise.all(
    courses.slice(0, FREE_LESSON_TRIES).map((course) => getCourse(course.slug).catch(() => null)),
  );
  const found = details.find((course) =>
    course?.outline.some((unit) =>
      unit.subunits.some((subunit) =>
        subunit.lessons.some((lesson) => lesson.isFreePreview && lesson.hasVideo),
      ),
    ),
  );
  return found ? `${routes.course(found.slug)}#course-content` : null;
}

/** The front page visitors see: courses first, then why, how to join, and the common questions. */
export async function Landing() {
  const locale = await getLocale();
  const [subjects, top] = await Promise.allSettled([
    getSubjects(),
    getCourses({ page: 1, sort: 'rating' }),
  ]);
  // The API is away for a moment: keep the last good copy of the page instead of
  // replacing it with one without courses. A build still works without the API.
  if (
    top.status === 'rejected' &&
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD
  ) {
    throw top.reason;
  }
  const topCourses = valueOr(top, null)?.items ?? [];
  const lists = await Promise.all(
    valueOr(subjects, []).map(async (subject) => ({
      subject,
      courses: await getCourses({ page: 1, sort: 'rating', subjectId: subject.id })
        .then((page) => page.items)
        .catch(() => topCourses.filter((course) => course.subject.id === subject.id)),
    })),
  );
  const filled = lists.filter((list) => list.courses.length > 0);
  const withCourses = filled.map((list) => list.subject);

  // Each course once: the best-rated ones, then the rest of each subject.
  const topIds = new Set(topCourses.map((course) => course.id));
  const rest = filled.flatMap((list) => list.courses.filter((course) => !topIds.has(course.id)));
  const items: RailItem[] = [...topCourses, ...rest].map((course) => ({
    id: course.id,
    subjectId: String(course.subject.id),
    inAll: topIds.has(course.id),
    card: <RailCard course={course} />,
  }));

  return (
    // data-landing: the closing band sits right on the footer.
    <div data-landing>
      <LandingHero subjects={withCourses} freeLessonHref={await findFreeLesson(topCourses)} />
      <div className={cn(column, 'flex flex-col gap-18 pt-6 pb-18 md:gap-26 md:pt-14 md:pb-26')}>
        <div className="flex flex-col gap-6 empty:hidden md:gap-12">
          <ExamPicks />
          {items.length > 0 ? (
            <CourseRail
              allHref={routes.courses}
              items={items}
              subjects={withCourses.map((subject) => ({
                id: String(subject.id),
                label: subjectName(subject, locale),
                href: catalogueHref(routes.courses, { subjectId: subject.id }),
              }))}
            />
          ) : null}
        </div>
        <FeatureRows />
        <StudentReviews courses={topCourses} />
        <JoinSteps />
        <Faq subjects={withCourses.map((subject) => subjectName(subject, locale))} />
      </div>
      <ClosingBand />
    </div>
  );
}
