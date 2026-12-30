import type { CourseCardDto } from '@/api/catalog';
import { Link } from '@/i18n/navigation';
import { Skeleton } from '@/ui/components/skeleton';
import { cn } from '@/ui/lib/utils';
import { Star } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { Duration } from '@/components/common/duration';
import { routes } from '@/lib/routes';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { CardPrice } from './card-price';

const CARD_SIZES = '(min-width: 1024px) 350px, (min-width: 640px) 50vw, 100vw';

/** One course in the catalogue (S-CAT-01). The whole card is the link. */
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
    <article className="group relative flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface transition-colors duration-150 hover:border-text">
      <CourseThumbnail
        url={course.thumbnailUrl}
        subject={course.subject}
        seed={course.id}
        sizes={CARD_SIZES}
        priority={priority}
      />
      <div className="flex flex-1 flex-col gap-1 px-4 pt-4 pb-3.5">
        <h3 className="line-clamp-2 text-base leading-snug font-semibold">
          <Link
            href={routes.course(course.slug)}
            className="underline-offset-4 group-hover:underline after:absolute after:inset-0 after:content-['']"
          >
            {course.title}
          </Link>
        </h3>
        {course.shortDescription ? (
          <p className="line-clamp-2 text-sm text-text-muted">{course.shortDescription}</p>
        ) : null}
        <p className="mt-2 text-sm">
          <span className="block truncate font-medium">{course.tutor.displayName}</span>
          <span className="block text-text-muted">
            {[
              course.targetExamYear ? t('examYear', { year: course.targetExamYear }) : null,
              tm(course.medium),
            ]
              .filter(Boolean)
              .join(', ')}
          </span>
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          {course.ratingCount > 0 ? (
            <span
              role="img"
              aria-label={`${t('rating', { rating })} ${t('ratingCount', { count: course.ratingCount })}`}
              className="inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Star aria-hidden="true" className="size-3.5" fill="currentColor" />
              <span className="font-semibold" data-numeric>
                {rating}
              </span>
              <span className="text-text-muted">
                {t('ratingCount', { count: course.ratingCount })}
              </span>
            </span>
          ) : null}
          <span className="text-text-muted">
            {t('lessons', { count: course.lessonCount })}
            {course.totalDurationSeconds > 0 ? (
              <>
                {', '}
                <Duration seconds={course.totalDurationSeconds} />
              </>
            ) : null}
          </span>
        </div>
        <CardPrice courseId={course.id} />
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
  oneRow = false,
}: {
  courses: readonly CourseCardDto[];
  /** 2: beside a side column (tutor page). */
  columns?: 2 | 3;
  /** Hide the 4th course where a row holds fewer. */
  oneRow?: boolean;
}) {
  return (
    // Four in a row depends on the room beside the side menu, not on the screen.
    <div className="@container">
      <ul
        className={cn(
          'grid grid-cols-1 gap-5 sm:grid-cols-2',
          columns === 3 && 'lg:grid-cols-3 @min-[78rem]:grid-cols-4',
        )}
      >
        {courses.map((course, index) => (
          <li
            key={course.id}
            className={cn('min-w-0', oneRow && index > 2 && 'hidden @min-[78rem]:block')}
          >
            <CourseCard course={course} priority={index < 3} />
          </li>
        ))}
      </ul>
    </div>
  );
}
