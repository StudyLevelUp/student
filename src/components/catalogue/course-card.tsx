import type { CourseCardDto } from '@/api/catalog';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { RatingStars } from '@/ui/components/rating';
import { Skeleton } from '@/ui/components/skeleton';
import { Clock, PlayCircle } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { Duration } from '@/components/common/duration';
import { routes } from '@/lib/routes';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { TutorAvatar } from '@/shared/components/tutor-avatar';

const CARD_SIZES = '(min-width: 1024px) 384px, (min-width: 640px) 50vw, 100vw';

/** Catalogue card: the whole card is one link to the course page. */
export function CourseCard({
  course,
  priority = false,
}: {
  course: CourseCardDto;
  priority?: boolean;
}) {
  const t = useTranslations('courseCard');
  const tm = useTranslations('medium');
  const format = useFormatter();
  const rating = format.number(course.averageRating, { maximumFractionDigits: 1 });

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface transition-[box-shadow,border-color] duration-200 ease-calm focus-within:shadow-raised hover:border-border-strong hover:shadow-raised">
      <div className="relative">
        <CourseThumbnail
          url={course.thumbnailUrl}
          subject={course.subject}
          sizes={CARD_SIZES}
          priority={priority}
        />
        <span className="absolute top-3 right-3 rounded-full bg-text/45 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
          {tm(course.medium)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4 md:px-[18px]">
        <h3 className="line-clamp-2 text-base leading-snug font-semibold md:text-[1.0625rem]">
          <Link
            href={routes.course(course.slug)}
            className="group-focus-within:text-primary-hover group-hover:text-primary-hover after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {course.title}
          </Link>
        </h3>
        {course.shortDescription ? (
          <p className="line-clamp-2 text-sm leading-normal text-text-muted">
            {course.shortDescription}
          </p>
        ) : null}
        <p className="flex min-w-0 items-center gap-2 text-sm text-text-muted">
          <TutorAvatar name={course.tutor.displayName} photoUrl={course.tutor.photoUrl} size="xs" />
          <span className="truncate font-medium text-text">{course.tutor.displayName}</span>
          {course.targetExamYear ? (
            <span className="shrink-0">
              <span aria-hidden="true">· </span>
              {t('examYear', { year: course.targetExamYear })}
            </span>
          ) : null}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3.5 gap-y-1 border-t border-border pt-3 text-sm text-text-muted">
          {course.ratingCount > 0 ? (
            <span className="inline-flex items-center gap-1">
              <span className="font-semibold text-text" data-numeric>
                {rating}
              </span>
              <RatingStars size="sm" value={course.averageRating} label={t('rating', { rating })} />
              <span>{t('ratingCount', { count: course.ratingCount })}</span>
            </span>
          ) : (
            <Badge tone="accent">{t('noRatings')}</Badge>
          )}
          <span className="inline-flex items-center gap-1">
            <PlayCircle aria-hidden="true" className="size-4" />
            {t('lessons', { count: course.lessonCount })}
          </span>
          {course.totalDurationSeconds > 0 ? (
            <span className="inline-flex items-center gap-1">
              <Clock aria-hidden="true" className="size-4" />
              <Duration seconds={course.totalDurationSeconds} />
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <Skeleton className="aspect-video rounded-none" />
      <div className="flex flex-col gap-3 p-4">
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

export function CourseGrid({
  courses,
  columns = 3,
}: {
  courses: readonly CourseCardDto[];
  /** 2: beside a side column (tutor page). */
  columns?: 2 | 3;
}) {
  return (
    <ul
      className={
        columns === 2
          ? 'grid grid-cols-1 gap-5 sm:grid-cols-2'
          : 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
      }
    >
      {courses.map((course, index) => (
        <li key={course.id}>
          <CourseCard course={course} priority={index < 3} />
        </li>
      ))}
    </ul>
  );
}

export function CourseGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul aria-hidden="true" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <CourseCardSkeleton />
        </li>
      ))}
    </ul>
  );
}
