'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/ui/components/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/ui/components/dialog';
import { Checkbox, FieldMessage, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { CircleHelp, CircleX, Clock, FileWarning, Flag, MonitorPlay, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FormAlert } from '@/shared/components/form-field';
import { clockTime } from '@/lib/player';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useReportsApi } from '@/api/reports';

const CATEGORIES = ['VIDEO_ISSUE', 'CONTENT_ERROR', 'WRONG_ANSWER', 'OTHER'] as const;
const ICONS = {
  VIDEO_ISSUE: MonitorPlay,
  CONTENT_ERROR: FileWarning,
  WRONG_ANSWER: CircleX,
  OTHER: CircleHelp,
} as const;
const MAX_LENGTH = 2000;

/** "Report a problem" with a lesson (S-RAT-05). */
export function ReportDialog({
  lessonId,
  positionSeconds,
  compact = false,
}: {
  lessonId: string;
  positionSeconds: () => number;
  /** An icon button (the name stays for screen readers and as a tooltip). */
  compact?: boolean;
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
  const category = useWatch({ control: form.control, name: 'category' });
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
        variant={compact ? 'outline' : 'ghost'}
        size={compact ? 'icon' : 'sm'}
        aria-label={compact ? t('open') : undefined}
        title={compact ? t('open') : undefined}
        onClick={() => {
          setAt(Math.floor(positionSeconds()));
          setWithTime(true);
          setOpen(true);
        }}
      >
        <Flag aria-hidden="true" className="size-4" />
        {compact ? null : t('open')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc('close')}>
          <div className="flex items-start gap-3.5 pr-10">
            <span
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-control bg-warning-soft text-warning"
            >
              <Flag className="size-5" />
            </span>
            <div className="flex flex-col gap-1">
              <DialogTitle>{t('title')}</DialogTitle>
              <DialogDescription>{t('description')}</DialogDescription>
            </div>
          </div>
          <form
            noValidate
            onSubmit={(event) => void onSubmit(event)}
            className="mt-5 flex flex-col gap-5"
          >
            <FormAlert message={formError} />
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-[0.9375rem] font-medium">{t('category')}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {CATEGORIES.map((value) => {
                  const Icon = ICONS[value];
                  const checked = category === value;
                  return (
                    <label
                      key={value}
                      className={cn(
                        'flex min-h-12 cursor-pointer items-center gap-2.5 rounded-control border px-3 py-2.5 text-sm transition-[border-color,background-color,box-shadow] duration-150 ease-calm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                        checked
                          ? 'border-primary bg-primary-soft font-medium text-primary-hover'
                          : 'border-border bg-surface hover:border-border-strong hover:bg-background',
                      )}
                    >
                      <input
                        type="radio"
                        value={value}
                        className="sr-only"
                        {...form.register('category')}
                      />
                      <Icon
                        aria-hidden="true"
                        className={cn(
                          'size-[1.125rem] shrink-0',
                          checked ? 'text-primary' : 'text-text-muted',
                        )}
                      />
                      <span className="leading-snug">{t(`categories.${value}`)}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="report-message" className="text-[0.9375rem] font-medium">
                  {t('message')}
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text-muted">
                  <Checkbox
                    checked={withTime}
                    onChange={(event) => {
                      setWithTime(event.target.checked);
                    }}
                  />
                  <Clock aria-hidden="true" className="size-3.5" />
                  {t.rich('withTime', {
                    time: clockTime(at),
                    b: (chunks) => <b className="font-semibold text-text tabular-nums">{chunks}</b>,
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

            <div className="-mx-6 -mb-6 flex flex-col-reverse gap-3 border-t border-border bg-background px-6 py-4 sm:flex-row sm:items-center">
              <p className="flex-1 text-sm text-text-muted">{t('checkNote')}</p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="flex-1 sm:flex-none"
                  onClick={() => {
                    setOpen(false);
                  }}
                >
                  {tc('cancel')}
                </Button>
                <Button type="submit" className="flex-1 sm:flex-none" loading={isSubmitting}>
                  <Send aria-hidden="true" className="size-4" />
                  {t('submit')}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
