import type { CourseCardDto } from '@/api/catalog';
import { Link } from '@/i18n/navigation';
import { routes } from '@/lib/routes';
import { getRecentReviews } from '@/lib/server-api';
import { initial } from '@/shared/lib/user';
import { getTranslations } from 'next-intl/server';
import { heading } from './parts';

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

/** Real reviews from students. Hidden when there is no review worth showing yet. */
export async function StudentReviews({ courses }: { courses: readonly CourseCardDto[] }) {
  const reviews = await pickReviews(courses);
  if (reviews.length === 0) return null;
  const t = await getTranslations('landing.reviews');
  return (
    <section aria-labelledby="reviews-title" className="flex flex-col gap-6">
      <div>
        <h2 id="reviews-title" className={heading}>
          {t('title')}
        </h2>
        <p className="mt-1 text-ui text-text-muted">{t('text')}</p>
      </div>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
        {reviews.map((review) => (
          <li key={review.id}>
            <figure className="m-0 flex h-full flex-col gap-4 rounded-card border border-border bg-surface p-5">
              <figcaption className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-on-primary"
                >
                  {initial(review.reviewerName)}
                </span>
                <span className="flex min-w-0 flex-col text-sm">
                  <span className="font-semibold">{review.reviewerName}</span>
                  <Link
                    href={routes.course(review.course.slug)}
                    className="truncate text-text-muted underline-offset-4 hover:text-text hover:underline"
                  >
                    {review.course.title}
                  </Link>
                </span>
              </figcaption>
              <blockquote className="text-ui leading-relaxed">{review.comment}</blockquote>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
