'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { usePathname } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/ui/components/dialog';
import { Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { MessageSquareHeart, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useErrorMessage } from '../lib/use-error-message';
import { FormAlert, FormField } from './form-field';
import { StarPicker } from './star-picker';
import { useFeedbackApi } from '@/api/feedback';

const MAX_MESSAGE = 4000;

function FeedbackForm({
  onDone,
  onSent,
  initialRating = 0,
}: {
  onDone: () => void;
  onSent?: () => void;
  initialRating?: number;
}) {
  const t = useTranslations('feedback');
  const tc = useTranslations('common');
  const feedbackApi = useFeedbackApi();
  const pathname = usePathname();
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z.object({
    rating: z.number().int().min(0).max(5),
    message: z.string().trim().min(2, t('messageRequired')).max(MAX_MESSAGE, t('messageTooLong')),
  });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { rating: initialRating, message: '' },
  });
  const { errors, isSubmitting } = form.formState;
  const length = useWatch({ control: form.control, name: 'message' }).length;
  const rating = useWatch({ control: form.control, name: 'rating' });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const body = {
      rating: values.rating || null,
      message: values.message,
      pageContext: pathname.slice(0, 200),
    };
    try {
      await feedbackApi.send(body);
      toast.success(t('thanks'));
      onSent?.();
      onDone();
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      className="mt-5 flex flex-col gap-4"
    >
      <FormAlert message={formError} />
      <fieldset className="flex flex-col gap-2 rounded-card bg-background px-4 py-3.5">
        <legend className="sr-only">{t('ratingLabel')}</legend>
        <p aria-hidden="true" className="text-[0.9375rem] font-medium">
          {t('ratingQuestion')}{' '}
          <span className="font-normal text-text-muted">({tc('optional')})</span>
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Controller
            control={form.control}
            name="rating"
            render={({ field }) => (
              <StarPicker
                name="feedback-rating"
                label={t('ratingLabel')}
                size="md"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <span
            aria-live="polite"
            className={cn(
              'text-sm',
              rating > 0 ? 'font-semibold text-accent-dark' : 'text-text-muted',
            )}
          >
            {t(`ratingWords.${String(rating) as '0' | '1' | '2' | '3' | '4' | '5'}`)}
          </span>
        </div>
      </fieldset>
      <FormField id="feedback-message" label={t('messageLabel')} error={errors.message?.message}>
        {(field) => (
          <div className="flex flex-col gap-1">
            <Textarea
              {...field}
              {...form.register('message')}
              rows={5}
              maxLength={MAX_MESSAGE}
              placeholder={t('placeholder')}
              className="resize-y"
            />
            <span
              className={cn(
                'self-end text-xs text-text-muted transition-opacity',
                length === 0 && 'opacity-0',
              )}
              data-numeric
            >
              {t('counter', { count: length, max: MAX_MESSAGE })}
            </span>
          </div>
        )}
      </FormField>
      <div className="-mx-6 mt-1 -mb-6 flex flex-col-reverse gap-3 border-t border-border bg-background px-6 py-4 sm:flex-row sm:items-center">
        <p className="flex-1 text-sm text-text-muted">{t('readNote')}</p>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" className="flex-1 sm:flex-none" onClick={onDone}>
            {tc('cancel')}
          </Button>
          <Button type="submit" className="flex-1 sm:flex-none" loading={isSubmitting}>
            <Send aria-hidden="true" className="size-4" />
            {t('send')}
          </Button>
        </div>
      </div>
    </form>
  );
}

/**
 * Pilot feedback about the app itself (S-RAT-06): an optional 1-5 rating and a
 * message. The page it was sent from goes along as context.
 *
 * Either pass `trigger` (the dialog keeps its own open state), or control it
 * with `open` and `onOpenChange`: needed when the opener lives in a menu that
 * unmounts as it closes.
 */
export function FeedbackDialog({
  trigger,
  open: controlledOpen,
  onOpenChange,
  onSent,
  initialRating,
}: {
  /** Renders the opener; call `open()` from it. */
  trigger?: (open: () => void) => ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Called once the feedback is saved. */
  onSent?: () => void;
  /** Stars already chosen where the dialog was opened from (1-5). */
  initialRating?: number;
}) {
  const t = useTranslations('feedback');
  const tc = useTranslations('common');
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = (next: boolean) => {
    setOwnOpen(next);
    onOpenChange?.(next);
  };
  return (
    <>
      {trigger?.(() => {
        setOpen(true);
      })}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc('close')}>
          <div className="flex items-start gap-3.5 pr-10">
            <span
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary"
            >
              <MessageSquareHeart className="size-[1.375rem]" />
            </span>
            <div className="flex flex-col gap-1">
              <DialogTitle>{t('title')}</DialogTitle>
              <DialogDescription>{t('intro')}</DialogDescription>
            </div>
          </div>
          {open ? (
            <FeedbackForm
              onSent={onSent}
              initialRating={initialRating}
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
