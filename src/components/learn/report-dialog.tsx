'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Checkbox, FieldMessage, RadioOption, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FormAlert } from '@/shared/components/form-field';
import { clockTime } from '@/lib/player';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useReportsApi } from '@/api/reports';

const CATEGORIES = ['VIDEO_ISSUE', 'CONTENT_ERROR', 'WRONG_ANSWER', 'OTHER'] as const;
const MAX_LENGTH = 2000;

/** "Report a problem" with a lesson (S-RAT-05). */
export function ReportDialog({
  lessonId,
  positionSeconds,
}: {
  lessonId: string;
  positionSeconds: () => number;
}) {
  const t = useTranslations('player.report');
  const tc = useTranslations('common');
  const reports = useReportsApi();
  const errorMessage = useErrorMessage();
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  // Where the video was when the dialog opened; sent first, so the team can find the problem.
  const [at, setAt] = useState(0);
  const [withTime, setWithTime] = useState(true);

  const schema = z.object({
    category: z.enum(CATEGORIES),
    description: z
      .string()
      .trim()
      .min(5, t('messageInvalid'))
      .max(MAX_LENGTH - 10),
  });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { category: 'VIDEO_ISSUE', description: '' },
  });
  const { errors, isSubmitting } = form.formState;
  const description = useWatch({ control: form.control, name: 'description' });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await reports.create({
        category: values.category,
        description: withTime ? `${clockTime(at)} ${values.description}` : values.description,
        lessonId,
      });
      toast.success(t('sent'));
      setOpen(false);
      form.reset();
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <>
      <Button
        variant="link"
        className="self-start text-sm"
        onClick={() => {
          setAt(Math.floor(positionSeconds()));
          setWithTime(true);
          setOpen(true);
        }}
      >
        {t('open')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc('close')}>
          <DialogHeader>
            <DialogTitle>{t('title')}</DialogTitle>
            <DialogDescription>{t('checkNote')}</DialogDescription>
          </DialogHeader>
          <form
            noValidate
            onSubmit={(event) => void onSubmit(event)}
            className="mt-4 flex flex-col gap-4"
          >
            <FormAlert message={formError} />
            <fieldset>
              <legend className="mb-1 text-sm font-medium">{t('category')}</legend>
              {CATEGORIES.map((value) => (
                <RadioOption
                  key={value}
                  value={value}
                  label={t(`categories.${value}`)}
                  className="min-h-11 items-center [&_input]:mt-0"
                  {...form.register('category')}
                />
              ))}
            </fieldset>

            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="report-message" className="text-sm font-medium">
                  {t('message')}
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text-muted">
                  <Checkbox
                    checked={withTime}
                    onChange={(event) => {
                      setWithTime(event.target.checked);
                    }}
                  />
                  {t.rich('withTime', {
                    time: clockTime(at),
                    b: (chunks) => <b className="font-mono font-normal text-text">{chunks}</b>,
                  })}
                </label>
              </div>
              <Textarea
                id="report-message"
                {...form.register('description')}
                maxLength={MAX_LENGTH - 10}
                rows={4}
                placeholder={t('placeholder')}
                aria-invalid={errors.description ? true : undefined}
                aria-describedby={errors.description ? 'report-message-error' : undefined}
                className="resize-y"
              />
              <div className="flex items-start justify-between gap-3">
                {errors.description?.message ? (
                  <FieldMessage id="report-message-error" tone="error">
                    {errors.description.message}
                  </FieldMessage>
                ) : (
                  <span />
                )}
                {description.length > MAX_LENGTH - 210 ? (
                  <span className="text-xs text-text-muted tabular-nums">
                    {description.length} / {MAX_LENGTH - 10}
                  </span>
                ) : null}
              </div>
            </div>

            <DialogFooter className="mt-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setOpen(false);
                }}
              >
                {tc('cancel')}
              </Button>
              <Button type="submit" loading={isSubmitting}>
                {t('submit')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
