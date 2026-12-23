'use client';

import type { PublicReviewDto } from '@/api/catalog';
import type { PageMetaDto } from '@/api/core';
import type { RatingSummaryDto } from '@/api/catalog';
import { Button } from '@/ui/components/button';
import { RatingBreakdown, RatingStars } from '@/ui/components/rating';
import { toast } from '@/ui/components/toaster';
import { MessageSquareReply } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useCatalogApi } from '@/api/catalog';

const PAGE_SIZE = 5;

function ReviewItem({ review }: { review: PublicReviewDto }) {
  const t = useTranslations('course');
  const format = useFormatter();
  return (
    <li className="flex flex-col gap-2 py-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold">{review.reviewerName}</span>
        <RatingStars
          size="sm"
          value={review.rating}
          label={t('averageOutOf', { rating: review.rating })}
        />
        <span className="text-sm text-text-muted">
          {format.dateTime(new Date(review.createdAt), { dateStyle: 'medium' })}
          {review.isEdited ? ` · ${t('edited')}` : ''}
        </span>
      </div>
      {review.comment ? <p className="whitespace-pre-line">{review.comment}</p> : null}
      {review.reply ? (
        <div className="ml-2 flex gap-2 rounded-control border-l-4 border-primary bg-primary-soft/60 px-3 py-2">
          <MessageSquareReply aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
          <div>
            <p className="text-sm font-semibold text-primary-hover">{t('tutorReply')}</p>
            <p className="whitespace-pre-line">{review.reply.body}</p>
          </div>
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
      <h2
        id="course-reviews"
        className="scroll-mt-32 text-xl font-semibold tracking-[-0.02em] md:text-[1.375rem]"
      >
        {t('reviewsTitle')}
      </h2>
      {rating.count > 0 ? (
        <div className="flex flex-col gap-6 rounded-card border border-border bg-surface p-5 sm:flex-row sm:items-center">
          <div className="flex flex-col items-center gap-1 sm:w-40">
            <span className="text-5xl font-bold">{average}</span>
            <RatingStars value={rating.average} label={t('averageOutOf', { rating: average })} />
            <span className="text-sm text-text-muted">
              {t('ratingCount', { count: rating.count })}
            </span>
          </div>
          <RatingBreakdown
            className="flex-1"
            distribution={rating.distribution}
            total={rating.count}
            rowLabel={(stars, count) => t('starsRow', { stars, count })}
          />
        </div>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-card bg-surface-muted px-4 py-3 text-text-muted">{t('noReviews')}</p>
      ) : (
        <ul className="divide-y divide-border">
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
