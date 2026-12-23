import type { CourseCardDto } from '@/api/catalog';
import { Link } from '@/i18n/navigation';
import { getRecentReviews } from '@/lib/server-api';
import { cn } from '@/ui/lib/utils';
import { initial } from '@/shared/lib/user';
import { RatingStars } from '@/ui/components/rating';
import { ArrowRight } from 'lucide-react';
import { getFormatter, getTranslations } from 'next-intl/server';

/** Shortest comment worth showing on the front page. */
const MIN_COMMENT = 20;
const SHOWN = 3;

interface Pick {
  id: string;
  rating: number;
  comment: string;
  reviewerName: string;
  course: CourseCardDto;
}

/**
 * Good recent reviews of the given courses: 4 or 5 stars, a real comment,
 * no repeated text, newest first, at most three.
 */
async function pickReviews(courses: readonly CourseCardDto[]): Promise<Pick[]> {
  const rated = courses.filter((course) => course.ratingCount > 0).slice(0, 4);
  const pages = await Promise.allSettled(
    rated.map((course) => getRecentReviews(Number(course.id))),
  );
  const seen = new Set<string>();
  const picks: (Pick & { createdAt: string })[] = [];
  pages.forEach((page, index) => {
    const course = rated[index];
    if (page.status !== 'fulfilled' || !course) return;
    for (const review of page.value.items) {
      const comment = review.comment?.trim() ?? '';
      const key = comment.toLowerCase();
      if (review.rating < 4 || comment.length < MIN_COMMENT || seen.has(key)) continue;
      seen.add(key);
      picks.push({ ...review, comment, course });
    }
  });
  picks.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  // One per course first, so the section shows more than one course when it can.
  const byCourse = new Set<string>();
  const first = picks.filter((pick) => {
    if (byCourse.has(pick.course.id)) return false;
    byCourse.add(pick.course.id);
    return true;
  });
  const rest = picks.filter((pick) => !first.includes(pick));
  return [...first, ...rest].slice(0, SHOWN);
}

/**
 * Real reviews from students, with the average rating across the listed
 * courses. Hidden when there is no review worth showing yet.
 */
export async function StudentReviews({ courses }: { courses: readonly CourseCardDto[] }) {
  const reviews = await pickReviews(courses);
  if (reviews.length === 0) return null;
  const t = await getTranslations('landing');
  const format = await getFormatter();

  const rated = courses.filter((course) => course.ratingCount > 0);
  const count = rated.reduce((sum, course) => sum + course.ratingCount, 0);
  const average =
    rated.reduce((sum, course) => sum + course.averageRating * course.ratingCount, 0) / count;
  const averageText = format.number(average, {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  });

  return (
    <section aria-labelledby="reviews-title" className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-[1200px] items-start gap-10 px-4 py-16 md:px-6 md:py-24 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-16">
        <div className="flex flex-col gap-4">
          <h2
            id="reviews-title"
            className="text-3xl font-semibold tracking-[-0.025em] md:text-[2.125rem]"
          >
            {t('reviews.title')}
          </h2>
          <div className="flex items-center gap-3.5">
            <span className="text-5xl leading-none font-semibold tracking-[-0.03em]" data-numeric>
              {averageText}
            </span>
            <span className="flex flex-col gap-1">
              <RatingStars value={average} label={t('reviews.stars', { rating: averageText })} />
              <span className="text-sm text-text-muted">{t('reviews.average', { count })}</span>
            </span>
          </div>
          <p className="max-w-[32ch] text-text-muted">{t('reviews.text')}</p>
          <Link
            href="/courses"
            className="group inline-flex items-center gap-1.5 self-start font-semibold text-primary hover:text-primary-hover"
          >
            {t('courses.browseAll')}
            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        <ul
          className={cn(
            'grid gap-4',
            reviews.length === 3 && 'md:grid-cols-3',
            reviews.length === 2 && 'md:grid-cols-2',
            reviews.length === 1 && 'max-w-xl',
          )}
        >
          {reviews.map((review) => (
            <li key={review.id}>
              <figure className="motion-reveal m-0 flex h-full flex-col gap-3.5 rounded-[14px] border border-border bg-surface p-5 md:p-6">
                <RatingStars
                  value={review.rating}
                  size="sm"
                  label={t('reviews.stars', { rating: review.rating })}
                />
                <blockquote className="flex-1 text-[1.03rem] leading-relaxed text-text">
                  “{review.comment}”
                </blockquote>
                <figcaption className="flex items-center gap-2.5 border-t border-border pt-3.5">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary-hover"
                  >
                    {initial(review.reviewerName)}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-sm font-semibold">{review.reviewerName}</span>
                    <Link
                      href={`/courses/${review.course.slug}`}
                      className="truncate text-[13px] text-text-muted hover:text-primary hover:underline"
                    >
                      {review.course.title}
                    </Link>
                  </span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
