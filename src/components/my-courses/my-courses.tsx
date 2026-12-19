'use client';

import { useAuth } from '@/api/auth';
import type { MyCourseDto } from '@/api/enrolments';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/ui/components/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { ProgressBar } from '@/ui/components/progress-bar';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { EllipsisVertical, PlayCircle } from 'lucide-react';
import { useFormatter, useNow, useTranslations } from 'next-intl';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { useState } from 'react';
import { FeedbackPrompt } from '@/components/feedback/feedback-prompt';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useEnrolmentsApi } from '@/api/enrolments';

type Tab = 'inProgress' | 'completed' | 'all';

/** Most recently studied first; never-opened courses by enrolment date. */
function byRecentActivity(a: MyCourseDto, b: MyCourseDto): number {
  const time = (item: MyCourseDto) => Date.parse(item.lastActivityAt ?? item.enrolledAt);
  return time(b) - time(a);
}

function LastStudied({ at }: { at: string }) {
  const t = useTranslations();
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const date = new Date(at);
  const when =
    now.getTime() - date.getTime() < 60_000
      ? t('relativeTime.justNow')
      : format.relativeTime(date, now);
  return (
    <p className="text-sm text-text-muted">
      <time dateTime={at}>{t('myCourses.lastStudied', { when })}</time>
    </p>
  );
}

function CourseRow({ item, onUnenrol }: { item: MyCourseDto; onUnenrol: () => void }) {
  const t = useTranslations('myCourses');
  const tp = useTranslations('courseProgress');
  const { course } = item;
  const action =
    item.status === 'COMPLETED'
      ? t('review')
      : item.status === 'NOT_STARTED'
        ? t('start')
        : t('continue');
  const badgeTone =
    item.status === 'COMPLETED' ? 'success' : item.status === 'IN_PROGRESS' ? 'primary' : 'neutral';

  return (
    <li className="flex gap-4 rounded-card border border-border bg-surface p-3 sm:p-4">
      <Link
        href={routes.learn(course.id)}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden w-48 shrink-0 self-start overflow-hidden rounded-control sm:block"
      >
        <CourseThumbnail url={course.thumbnailUrl} subject={course.subject} sizes="192px" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg leading-snug font-semibold">
              <Link href={routes.learn(course.id)} className="hover:text-primary-hover">
                {course.title}
              </Link>
            </h2>
            <p className="text-sm text-text-muted">{course.tutor.displayName}</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('options', { title: course.title })}
              >
                <EllipsisVertical aria-hidden="true" className="size-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem asChild>
                <Link href={routes.courseProgress(course.id)}>{tp('open')}</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={routes.course(course.slug)}>{t('viewCourse')}</Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-danger"
                onSelect={() => {
                  onUnenrol();
                }}
              >
                {t('unenrol')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={badgeTone}>{t(`status.${item.status}`)}</Badge>
          {item.isUnpublished ? (
            <span className="text-sm text-text-muted">{t('unpublished')}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          <ProgressBar
            value={item.progressPercent}
            label={t('progressLabel', { title: course.title })}
            className="max-w-sm"
          />
          <span className="text-sm whitespace-nowrap text-text-muted">
            {t('progress', { completed: item.lessonsCompleted, total: item.lessonsTotal })}
          </span>
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          {item.lastActivityAt ? <LastStudied at={item.lastActivityAt} /> : <span />}
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="ghost">
              <Link href={routes.courseProgress(course.id)}>{tp('open')}</Link>
            </Button>
            <Button asChild size="sm" variant={item.status === 'COMPLETED' ? 'outline' : 'primary'}>
              <Link href={routes.learn(course.id)}>
                <PlayCircle aria-hidden="true" className="size-4" />
                {action}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </li>
  );
}

/** My Courses (S-DASH-01): enrolled courses with progress, and unenrol (S-ENR-03). */
export function MyCourses() {
  const t = useTranslations('myCourses');
  const tc = useTranslations('common');
  const enrolments = useEnrolmentsApi();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [tab, setTab] = useState<Tab>('inProgress');
  const [leaving, setLeaving] = useState<MyCourseDto | null>(null);

  const key = queryKeys.myCourses(user?.id ?? '');
  const query = useQuery({
    queryKey: key,
    // The pilot has a handful of courses per student: one page holds them all.
    queryFn: async () => (await enrolments.myCourses()).items.toSorted(byRecentActivity),
    enabled: user !== null,
  });

  const unenrol = useMutation({
    mutationFn: (item: MyCourseDto) => enrolments.unenrol(item.course.id),
    onSuccess: (_result, item) => {
      queryClient.setQueryData<MyCourseDto[]>(key, (old) =>
        old?.filter((course) => course.course.id !== item.course.id),
      );
      toast.success(t('unenrolled', { title: item.course.title }));
      setLeaving(null);
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: key }),
        queryClient.invalidateQueries({ queryKey: ['continue-learning'] }),
        queryClient.invalidateQueries({ queryKey: ['course'] }),
        queryClient.invalidateQueries({ queryKey: ['outline'] }),
      ]);
    },
  });

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label={tc('loading')}>
        <Skeleton className="h-11 w-72" />
        <Skeleton className="h-36 w-full rounded-card" />
        <Skeleton className="h-36 w-full rounded-card" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void query.refetch()}>{tc('retry')}</Button>}
      />
    );
  }

  const items = query.data;
  const browse = (
    <Button asChild>
      <Link href="/courses">{t('browse')}</Link>
    </Button>
  );

  if (items.length === 0) {
    return <EmptyState title={t('emptyTitle')} description={t('emptyText')} action={browse} />;
  }

  const lists: Record<Tab, MyCourseDto[]> = {
    inProgress: items.filter((item) => item.status !== 'COMPLETED'),
    completed: items.filter((item) => item.status === 'COMPLETED'),
    all: items,
  };
  const empty: Record<Tab, { title: string; text: string }> = {
    inProgress: { title: t('emptyInProgressTitle'), text: t('emptyInProgressText') },
    completed: { title: t('emptyCompletedTitle'), text: t('emptyCompletedText') },
    all: { title: t('emptyTitle'), text: t('emptyText') },
  };
  const labels: Record<Tab, string> = {
    inProgress: t('tabInProgress'),
    completed: t('tabCompleted'),
    all: t('tabAll'),
  };

  return (
    <>
      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value as Tab);
        }}
      >
        <TabsList aria-label={t('tabs')}>
          {(Object.keys(lists) as Tab[]).map((name) => (
            <TabsTrigger key={name} value={name}>
              {labels[name]} ({lists[name].length})
            </TabsTrigger>
          ))}
        </TabsList>
        {(Object.keys(lists) as Tab[]).map((name) => (
          <TabsContent key={name} value={name} className="mt-4">
            {lists[name].length === 0 ? (
              <EmptyState
                title={empty[name].title}
                description={empty[name].text}
                action={name === 'completed' ? undefined : browse}
              />
            ) : (
              <ul className="flex flex-col gap-3">
                {lists[name].map((item) => (
                  <CourseRow
                    key={item.course.id}
                    item={item}
                    onUnenrol={() => {
                      setLeaving(item);
                    }}
                  />
                ))}
              </ul>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Ask for pilot feedback once the student has studied something. */}
      {items.some((item) => item.lessonsCompleted > 0) ? <FeedbackPrompt className="mt-8" /> : null}

      <Dialog
        open={leaving !== null}
        onOpenChange={(open) => {
          if (!open && !unenrol.isPending) setLeaving(null);
        }}
      >
        <DialogContent closeLabel={tc('close')}>
          <DialogTitle className="pr-10">{t('unenrolTitle')}</DialogTitle>
          <DialogDescription className="mt-2">
            {t('unenrolText', { title: leaving?.course.title ?? '' })}
          </DialogDescription>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={unenrol.isPending}
              onClick={() => {
                setLeaving(null);
              }}
            >
              {tc('cancel')}
            </Button>
            <Button
              variant="danger"
              loading={unenrol.isPending}
              onClick={() => {
                if (leaving) unenrol.mutate(leaving);
              }}
            >
              {t('unenrolConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
