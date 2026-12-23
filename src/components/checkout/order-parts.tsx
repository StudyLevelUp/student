'use client';

import { useCatalogApi } from '@/api/catalog';
import { Skeleton } from '@/ui/components/skeleton';
import { cn } from '@/ui/lib/utils';
import { useQuery } from '@tanstack/react-query';
import {
  BadgeCheck,
  Check,
  Clock,
  ClipboardList,
  Mail,
  PlayCircle,
  ReceiptText,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Duration } from '@/components/common/duration';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { brand } from '@/config/brand';
import { subjectName } from '@/shared/lib/format';

const STAGES = ['review', 'place', 'pay', 'learn'] as const;

/**
 * Review → Place order → Pay → Start learning. `current` is the step the
 * student is on (0-3); `complete` ticks every step; `stopped` replaces the
 * current step's name with why the order ended (cancelled, failed…).
 */
export function OrderStepper({
  current,
  complete = false,
  stopped,
  className,
}: {
  current: 0 | 1 | 2 | 3;
  complete?: boolean;
  stopped?: string;
  className?: string;
}) {
  const t = useTranslations('checkout.stages');
  return (
    <ol aria-label={t('label')} className={cn('flex items-center gap-2 sm:gap-3', className)}>
      {STAGES.map((stage, index) => {
        const done = complete || index < current;
        const isCurrent = !complete && index === current;
        const halted = isCurrent && stopped !== undefined;
        return (
          <li key={stage} className={cn('flex items-center gap-2 sm:gap-3', index < 3 && 'flex-1')}>
            <span className="flex items-center gap-2" aria-current={isCurrent ? 'step' : undefined}>
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-[26px] shrink-0 items-center justify-center rounded-full text-[0.8125rem] font-semibold',
                  halted
                    ? 'bg-surface-muted text-text-muted'
                    : done
                      ? 'bg-primary text-white'
                      : isCurrent
                        ? 'border-2 border-primary bg-surface text-primary'
                        : 'border-[1.5px] border-border-strong bg-surface text-text-muted',
                )}
              >
                {halted ? (
                  <X className="size-3.5" strokeWidth={2.6} />
                ) : done ? (
                  <Check className="size-3.5" strokeWidth={2.8} />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  'text-sm whitespace-nowrap',
                  done || (isCurrent && !halted)
                    ? 'font-semibold text-text'
                    : 'font-medium text-text-muted',
                  // On phones only the current step keeps its name.
                  !isCurrent && 'max-sm:sr-only',
                )}
              >
                {halted ? stopped : t(stage)}
                {done ? <span className="sr-only"> ({t('done')})</span> : null}
              </span>
            </span>
            {index < 3 ? (
              <span
                aria-hidden="true"
                className={cn(
                  'h-0.5 min-w-3 flex-1 rounded-full',
                  complete || index < current ? 'bg-primary' : 'bg-border',
                )}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

/** A white card with an optional heading. */
export function Panel({
  title,
  icon: Icon,
  children,
  className,
}: {
  title?: string;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('rounded-card border border-border bg-surface p-4 md:p-5', className)}>
      {title ? (
        <h2 className="mb-3.5 flex items-center gap-2 text-base font-semibold">
          {Icon ? <Icon aria-hidden="true" className="size-[1.0625rem] text-text-muted" /> : null}
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}

/** The three steps of paying by email until online payment arrives. */
export function HowToPay({
  orderId,
  layout = 'list',
}: {
  orderId?: string;
  layout?: 'list' | 'row';
}) {
  const t = useTranslations('checkout');
  const email = brand.supportEmail;
  const steps = [
    {
      icon: Mail,
      title: t('how1'),
      text: orderId
        ? t.rich('how1TextOrder', {
            id: orderId,
            email,
            b: (chunks) => <strong className="font-semibold text-text">{chunks}</strong>,
          })
        : t('how1Text', { email }),
    },
    { icon: ReceiptText, title: t('how2'), text: t('how2Text') },
    { icon: PlayCircle, title: t('how3'), text: t('how3Text') },
  ];
  return (
    <ol className={cn('grid gap-4', layout === 'row' && 'sm:grid-cols-3')}>
      {steps.map((step) => (
        <li key={step.title} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary"
          >
            <step.icon className="size-4" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-[0.9375rem] font-semibold">{step.title}</span>
            <span className="text-sm break-words text-text-muted">{step.text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The course being bought: cover, subject, medium, year, teacher and what it holds. */
export function CourseBrief({
  courseId,
  compact = false,
}: {
  courseId: string;
  compact?: boolean;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const catalog = useCatalogApi();
  const query = useQuery({
    queryKey: ['course-brief', courseId],
    queryFn: () => catalog.course(courseId),
    staleTime: 5 * 60_000,
  });
  if (query.isPending) return <Skeleton className="h-28 w-full rounded-control" />;
  // The rest of the page still says what is bought; the card is extra.
  if (query.isError) return null;
  const course = query.data;
  const facts = [
    subjectName(course.subject, locale),
    t(`medium.${course.medium}`),
    course.targetExamYear ? t('home.examYear', { year: course.targetExamYear }) : null,
  ].filter(Boolean);

  return (
    <div className="flex items-start gap-4">
      <CourseThumbnail
        url={course.thumbnailUrl}
        subject={course.subject}
        sizes="200px"
        className={cn('shrink-0 rounded-control', compact ? 'w-28 sm:w-36' : 'w-28 sm:w-48')}
      />
      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-[0.8125rem] font-medium text-text-muted">{facts.join(' · ')}</p>
        <p className="leading-snug font-semibold sm:text-[1.0625rem]">{course.title}</p>
        <p className="flex min-w-0 items-center gap-2 text-sm text-text-muted">
          <TutorAvatar name={course.tutor.displayName} photoUrl={course.tutor.photoUrl} size="xs" />
          <span className="truncate font-medium text-text">{course.tutor.displayName}</span>
          {course.tutor.isVerified ? (
            <BadgeCheck
              aria-label={t('common.verified')}
              className="size-4 shrink-0 text-primary"
            />
          ) : null}
        </p>
        {compact ? null : (
          <p className="hidden flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-text-muted sm:flex">
            <span className="inline-flex items-center gap-1.5">
              <PlayCircle aria-hidden="true" className="size-3.5" />
              {t('course.lessons', { count: course.lessonCount })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock aria-hidden="true" className="size-3.5" />
              <Duration seconds={course.totalDurationSeconds} />
            </span>
            {course.quizzes.length > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <ClipboardList aria-hidden="true" className="size-3.5" />
                {t('course.includesQuizzes', { count: course.quizzes.length })}
              </span>
            ) : null}
          </p>
        )}
      </div>
    </div>
  );
}
