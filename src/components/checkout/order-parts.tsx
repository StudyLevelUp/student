'use client';

import { useCatalogApi } from '@/api/catalog';
import { Skeleton } from '@/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Duration } from '@/components/common/duration';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { brand } from '@/config/brand';

/** The three steps of paying by email until online payment arrives. */
export function HowToPay({ title, orderId }: { title: string; orderId?: string }) {
  const t = useTranslations('checkout');
  const email = brand.supportEmail;
  const steps = [
    {
      title: t('how1'),
      text: orderId ? t('how1TextOrder', { id: orderId, email }) : t('how1Text', { email }),
    },
    { title: t('how2'), text: t('how2Text') },
    { title: t('how3'), text: t('how3Text') },
  ];
  return (
    <section aria-labelledby="how-to-pay" className="flex min-w-0 flex-col gap-3">
      <h2 id="how-to-pay" className="text-[1.0625rem] font-semibold">
        {title}
      </h2>
      <ol className="divide-y divide-border border-y border-border">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-4 py-3.5">
            <span aria-hidden="true" className="w-4.5 shrink-0">
              {index + 1}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-ui font-semibold">{step.title}</span>
              <span className="text-sm break-words text-text-muted">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-text-muted">{t('cardSoon')}</p>
    </section>
  );
}

/** The course being bought: picture, teacher, medium and what it holds. */
export function CourseBrief({ courseId, title }: { courseId: string; title?: string }) {
  const t = useTranslations();
  const catalog = useCatalogApi();
  const query = useQuery({
    queryKey: ['course-brief', courseId],
    queryFn: () => catalog.course(courseId),
    staleTime: 5 * 60_000,
  });
  if (query.isPending) return <Skeleton className="h-25 w-full rounded-card" />;
  // The rest of the page still says what is bought; the card is extra.
  if (query.isError) {
    return title ? (
      <p className="rounded-card border border-border bg-surface px-5 py-4 font-semibold">
        {title}
      </p>
    ) : null;
  }
  const course = query.data;

  return (
    <div className="flex items-center gap-4 rounded-card border border-border bg-surface p-3.5">
      <CourseThumbnail
        url={course.thumbnailUrl}
        subject={course.subject}
        seed={course.id}
        sizes="128px"
        className="w-28 shrink-0 rounded-inner sm:w-32"
      />
      <div className="min-w-0">
        <p className="text-[1.0625rem] leading-snug font-semibold">{course.title}</p>
        <p className="text-sm text-text-muted">
          {course.tutor.displayName}, {t(`medium.${course.medium}`)}
        </p>
        <p className="text-sm text-text-muted">
          {t('course.lessons', { count: course.lessonCount })},{' '}
          <Duration seconds={course.totalDurationSeconds} />
        </p>
      </div>
    </div>
  );
}
