'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/ui/components/dialog';
import { Select, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { Flag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useReportsApi } from '@/api/reports';

const CATEGORIES = ['VIDEO_ISSUE', 'CONTENT_ERROR', 'WRONG_ANSWER', 'OTHER'] as const;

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

  const schema = z.object({
    category: z.enum(CATEGORIES),
    description: z.string().trim().min(5, t('messageInvalid')).max(2000),
  });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { category: 'VIDEO_ISSUE', description: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await reports.create({ ...values, lessonId });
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
          // Start the message with the video time, which helps the team find the problem.
          const seconds = Math.floor(positionSeconds());
          if (!form.getValues('description')) {
            const minutes = Math.floor(seconds / 60);
            form.setValue(
              'description',
              `${String(minutes)}:${String(seconds % 60).padStart(2, '0')} `,
            );
          }
          setOpen(true);
        }}
      >
        <Flag aria-hidden="true" className="size-4" />
        {compact ? null : t('open')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc('close')}>
          <DialogTitle className="pr-10">{t('title')}</DialogTitle>
          <DialogDescription className="mt-1">{t('description')}</DialogDescription>
          <form
            noValidate
            onSubmit={(event) => void onSubmit(event)}
            className="mt-4 flex flex-col gap-4"
          >
            <FormAlert message={formError} />
            <FormField id="report-category" label={t('category')}>
              {(field) => (
                <Select {...field} {...form.register('category')}>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {t(`categories.${category}`)}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
            <FormField
              id="report-message"
              label={t('message')}
              hint={t('messageHint')}
              error={errors.description?.message}
            >
              {(field) => (
                <Textarea {...field} {...form.register('description')} maxLength={2000} rows={4} />
              )}
            </FormField>
            <DialogFooter className="mt-2">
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
