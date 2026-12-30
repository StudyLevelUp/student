import type { CourseCardDto } from '@/api/catalog';
import { CardPrice } from '@/components/catalogue/card-price';
import { Link } from '@/i18n/navigation';
import { routes } from '@/lib/routes';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { Star } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';

/** A course in the front page's sliding row: shorter than a catalogue card. */
export function RailCard({ course }: { course: CourseCardDto }) {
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
        sizes="300px"
      />
      <div className="flex flex-1 flex-col gap-0.5 p-4">
        <p className="truncate text-sm text-text-muted">{course.tutor.displayName}</p>
        <h3 className="line-clamp-2 text-base leading-snug font-semibold">
          <Link
            href={routes.course(course.slug)}
            className="underline-offset-4 group-hover:underline after:absolute after:inset-0 after:content-['']"
          >
            {course.title}
          </Link>
        </h3>
        <p className="text-sm text-text-muted">
          {[
            course.targetExamYear ? t('examYear', { year: String(course.targetExamYear) }) : null,
            tm(course.medium),
          ]
            .filter(Boolean)
            .join(', ')}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm">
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
          ) : (
            <span className="text-text-muted">{t('noRatings')}</span>
          )}
          <CardPrice courseId={course.id} />
        </div>
      </div>
    </article>
  );
}
