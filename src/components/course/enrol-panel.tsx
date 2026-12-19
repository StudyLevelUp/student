'use client';

import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { CircleCheck, PlayCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { routes } from '@/lib/routes';
import { useEnrolment } from './enrolment-context';

/** The main call to action: Enrol for free, or the enrolled state. */
function EnrolAction({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('course');
  const { courseId, checking, isEnrolled, enrolling, enrol } = useEnrolment();

  if (checking) return <Skeleton className="h-12 w-full" />;

  if (isEnrolled) {
    return (
      <div className="flex flex-col gap-2">
        {compact ? null : (
          <p className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-success">
            <CircleCheck aria-hidden="true" className="size-4" />
            {t('enrolled')}
          </p>
        )}
        <Button asChild size="lg" fullWidth>
          <Link href={routes.learn(courseId)}>
            <PlayCircle aria-hidden="true" className="size-5" />
            {t('continue')}
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <Button size="lg" fullWidth loading={enrolling} onClick={enrol}>
        {t('enrolFree')}
      </Button>
      {compact ? null : <p className="text-center text-sm text-text-muted">{t('enrolHint')}</p>}
    </div>
  );
}

/** Desktop: sticky card beside the content. */
export function EnrolCard({ children }: { children?: ReactNode }) {
  return (
    <div className="hidden flex-col gap-4 lg:flex">
      {children}
      <EnrolAction />
    </div>
  );
}

/** Phones and tablets: fixed bar above the bottom navigation. */
export function EnrolBar() {
  return (
    <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-border bg-surface/95 p-3 backdrop-blur md:bottom-0 lg:hidden">
      <div className="mx-auto max-w-xl">
        <EnrolAction compact />
      </div>
    </div>
  );
}
