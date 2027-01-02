'use client';

import type { PublicReviewDto } from '@/api/catalog';
import type { PageMetaDto } from '@/api/core';
import type { RatingSummaryDto } from '@/api/catalog';
import { Button } from '@/ui/components/button';
import { RatingBreakdown, RatingStars } from '@/ui/components/rating';
import { toast } from '@/ui/components/toaster';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { sectionTitle } from './section-title';
import { useCatalogApi } from '@/api/catalog';
import { useDateFormat } from '@/lib/use-date-format';

const PAGE_SIZE = 5;

function ReviewItem({ review }: { review: PublicReviewDto }) {
  const t = useTranslations('course');
  const formatDate = useDateFormat();
  return (
    <li className="flex flex-col gap-2 border-t border-border py-4.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-semibold">{review.reviewerName}</span>
        <RatingStars
          size="sm"
          value={review.rating}
          label={t('averageOutOf', { rating: review.rating })}
        />
        <span className="text-text-muted">
          {formatDate(review.createdAt, {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
          {review.isEdited ? `, ${t('edited')}` : ''}
        </span>
      </div>
      {review.comment ? (
        <p className="max-w-[70ch] text-ui whitespace-pre-line">{review.comment}</p>
      ) : null}
      {review.reply ? (
        <div className="rounded-control bg-surface-muted px-3.5 py-3 text-sm">
          <p className="font-semibold">{t('tutorReply')}</p>
          <p className="whitespace-pre-line">{review.reply.body}</p>
        </div>
      ) : null}
    </li>
  );
}

/**
 * Ratings and reviews (S-CRS-05): average, 5→1 breakdown, and the newest
 * reviews (first page from the server, more on request).
 */
export function Reviews({
  courseId,
  rating,
  initial,
}: {
  courseId: string;
  rating: RatingSummaryDto;
  initial: { items: PublicReviewDto[]; meta: PageMetaDto } | null;
}) {
  const t = useTranslations('course');
  const tc = useTranslations('common');
  const format = useFormatter();
  const catalog = useCatalogApi();
  const errorMessage = useErrorMessage();
  const [items, setItems] = useState(initial?.items ?? []);
  const [page, setPage] = useState(initial ? 1 : 0);
  const [totalPages, setTotalPages] = useState(initial?.meta.totalPages ?? 1);
  const [loading, setLoading] = useState(false);

  const loadMore = async () => {
    setLoading(true);
    try {
      const next = await catalog.reviews(courseId, page + 1, PAGE_SIZE);
      setItems((current) => {
        const seen = new Set(current.map((review) => review.id));
        return [...current, ...next.items.filter((review) => !seen.has(review.id))];
      });
      setPage(next.meta.page);
      setTotalPages(next.meta.totalPages);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const average = format.number(rating.average, { maximumFractionDigits: 1 });

  return (
    <section aria-labelledby="course-reviews" className="flex flex-col gap-4">
      <h2 id="course-reviews" className={sectionTitle}>
        {t('reviewsTitle')}
      </h2>
      {rating.count > 0 ? (
        <div className="flex max-w-xl flex-wrap items-center gap-x-10 gap-y-4">
          <div>
            <p
              className="text-[2.75rem] leading-none font-semibold tracking-[-0.03em]"
              data-numeric
            >
              <span className="sr-only">{t('averageOutOf', { rating: average })}</span>
              <span aria-hidden="true">{average}</span>
            </p>
            <p className="mt-1 text-sm text-text-muted">
              {t('ratingCount', { count: rating.count })}
            </p>
          </div>
          <RatingBreakdown
            className="flex-1 basis-60"
            distribution={rating.distribution}
            total={rating.count}
            rowLabel={(stars, count) => t('starsRow', { stars, count })}
          />
        </div>
      ) : null}

      {items.length === 0 ? (
        <p className="text-ui text-text-muted">{t('noReviews')}</p>
      ) : (
        <ul className="border-b border-border">
          {items.map((review) => (
            <ReviewItem key={review.id} review={review} />
          ))}
        </ul>
      )}

      {page < totalPages ? (
        <Button
          variant="outline"
          loading={loading}
          onClick={() => void loadMore()}
          className="self-start"
        >
          {loading ? tc('loading') : t('loadMoreReviews')}
        </Button>
      ) : null}
    </section>
  );
}
