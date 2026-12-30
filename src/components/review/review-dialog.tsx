'use client';

import type { MyReviewDto } from '@/api/reviews';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { FieldMessage, Label, Textarea } from '@/ui/components/form-controls';
import { RatingStars } from '@/ui/components/rating';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FormAlert } from '@/shared/components/form-field';
import { StarPicker } from '@/shared/components/star-picker';
import { queryKeys } from '@/api/query-keys';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useReviewsApi } from '@/api/reviews';

const MAX_COMMENT = 1000;

function ReviewForm({
  courseId,
  existing,
  onDone,
}: {
  courseId: string;
  existing: MyReviewDto | null;
  onDone: () => void;
}) {
  const t = useTranslations('review');
  const tc = useTranslations('common');
  const reviews = useReviewsApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [comment, setComment] = useState(existing?.comment ?? '');
  const [showErrors, setShowErrors] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.myReview(courseId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews(courseId) }),
      queryClient.invalidateQueries({ queryKey: ['course'] }),
    ]);
  };

  const save = useMutation({
    mutationFn: async () => {
      const body = { rating, comment: comment.trim() || null };
      return existing ? reviews.update(courseId, body) : reviews.create(courseId, body);
    },
    onSuccess: async () => {
      toast.success(existing ? t('updated') : t('saved'));
      await refresh();
      onDone();
    },
    onError: (error) => {
      setFormError(errorMessage(error));
    },
  });
  const remove = useMutation({
    mutationFn: async () => {
      await reviews.remove(courseId);
    },
    onSuccess: async () => {
      toast.success(t('deleted'));
      await refresh();
      onDone();
    },
    onError: (error) => {
      setFormError(errorMessage(error));
    },
  });

  const tooLong = comment.length > MAX_COMMENT;
  const ratingMissing = rating === 0;

  if (confirmDelete) {
    return (
      <>
        <DialogDescription className="mt-4 text-ui text-text">
          {t('deleteConfirm')}
        </DialogDescription>
        <FormAlert message={formError} />
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              setConfirmDelete(false);
            }}
          >
            {tc('cancel')}
          </Button>
          <Button
            variant="danger"
            loading={remove.isPending}
            onClick={() => {
              remove.mutate();
            }}
          >
            {t('delete')}
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <form
      noValidate
      className="mt-4 flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setShowErrors(true);
        setFormError(null);
        if (ratingMissing || tooLong) return;
        save.mutate();
      }}
    >
      <FormAlert message={formError} />
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{t('rating')}</span>
        <StarPicker value={rating} onChange={setRating} invalid={showErrors && ratingMissing} />
        {showErrors && ratingMissing ? (
          <FieldMessage tone="error">{t('ratingRequired')}</FieldMessage>
        ) : null}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="review-comment">
          {t('comment')} <span className="font-normal text-text-muted">({tc('optional')})</span>
        </Label>
        <Textarea
          id="review-comment"
          rows={4}
          value={comment}
          onChange={(event) => {
            setComment(event.target.value);
          }}
          aria-describedby="review-comment-hint"
          aria-invalid={tooLong || undefined}
        />
        <FieldMessage id="review-comment-hint" tone={tooLong ? 'error' : undefined}>
          {tooLong ? t('commentTooLong') : t('commentHint')} ({comment.length}/{MAX_COMMENT})
        </FieldMessage>
      </div>
      <DialogFooter className={cn(existing && 'sm:justify-between')}>
        {existing ? (
          <Button
            type="button"
            variant="ghost"
            className="text-danger"
            onClick={() => {
              setConfirmDelete(true);
            }}
          >
            {t('delete')}
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={onDone}>
            {tc('cancel')}
          </Button>
        )}
        <Button type="submit" loading={save.isPending}>
          {existing ? t('update') : t('save')}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function useMyReview(courseId: string) {
  const reviews = useReviewsApi();
  return useQuery({
    queryKey: queryKeys.myReview(courseId),
    queryFn: () => reviews.mine(courseId),
  });
}

/**
 * Write, edit or delete my review of a course (S-RAT-01..03). Only offered
 * once the course is completed; `variant="card"` also shows the review.
 */
export function ReviewPrompt({
  courseId,
  variant = 'button',
  className,
}: {
  courseId: string;
  variant?: 'button' | 'card';
  className?: string;
}) {
  const t = useTranslations('review');
  const tc = useTranslations('common');
  const tcourse = useTranslations('course');
  const state = useMyReview(courseId);
  const [open, setOpen] = useState(false);

  if (!state.data) return null;
  const { review, canReview } = state.data;
  if (!review && !canReview) return null;

  const trigger = (
    <Button
      variant="outline"
      onClick={() => {
        setOpen(true);
      }}
    >
      <Star aria-hidden="true" className="size-4" />
      {review ? t('edit') : t('write')}
    </Button>
  );

  return (
    <>
      {variant === 'card' ? (
        <section
          aria-labelledby="my-review-title"
          className={cn(
            'flex flex-col gap-3 rounded-card border border-border bg-surface p-5',
            className,
          )}
        >
          <h2 id="my-review-title" className="text-[1.0625rem] font-semibold">
            {review ? t('yourReview') : t('title')}
          </h2>
          {review ? (
            <>
              <RatingStars
                value={review.rating}
                label={tcourse('averageOutOf', { rating: review.rating })}
              />
              {review.comment ? <p className="whitespace-pre-line">{review.comment}</p> : null}
              {review.isHidden ? <p className="text-sm text-warning">{t('hidden')}</p> : null}
              {review.reply ? (
                <div className="rounded-control bg-surface-muted px-3.5 py-3 text-sm">
                  <p className="font-semibold">{t('tutorReply')}</p>
                  <p className="whitespace-pre-line">{review.reply.body}</p>
                </div>
              ) : null}
            </>
          ) : null}
          <div className="self-start">{trigger}</div>
        </section>
      ) : (
        <div className={className}>{trigger}</div>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc('close')}>
          <DialogHeader>
            <DialogTitle>{review ? t('editTitle') : t('title')}</DialogTitle>
          </DialogHeader>
          {open ? (
            <ReviewForm
              courseId={courseId}
              existing={review}
              onDone={() => {
                setOpen(false);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
