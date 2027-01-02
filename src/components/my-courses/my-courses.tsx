'use client';

import { useAuth } from '@/api/auth';
import type { SubjectDto } from '@/api/catalog';
import type { MyCourseDto } from '@/api/enrolments';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { Select } from '@/ui/components/form-controls';
import { ProgressBar } from '@/ui/components/progress-bar';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Ellipsis, LogOut } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { useDayAgo } from '@/lib/use-day-ago';
import { PageHeader, rowsBox } from '@/components/common/page';
import { Section } from '@/components/common/section';
import { useState } from 'react';
import { FeedbackPrompt } from '@/components/feedback/feedback-prompt';
import { SubjectStartLinks } from '@/components/catalogue/home-dashboard';
import {
  byRecentActivity,
  useContinueLearning,
  useMyCourses,
} from '@/components/catalogue/home-queries';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useEnrolmentsApi } from '@/api/enrolments';
import { useDateFormat } from '@/lib/use-date-format';

type Tab = 'inProgress' | 'completed' | 'all';
type Sort = 'recent' | 'progress' | 'title';

/** One course: picture, where the student is, and the way on. `current` is the yellow one. */
function CourseRow({
  item,
  next,
  current,
  onUnenrol,
}: {
  item: MyCourseDto;
  /** The lesson to go on with, where it is known. */
  next?: string;
  current: boolean;
  onUnenrol: () => void;
}) {
  const t = useTranslations();
  const formatDate = useDateFormat();
  const dayAgo = useDayAgo();
  const { course } = item;
  const done = item.status === 'COMPLETED';
  const action = done
    ? t('myCourses.review')
    : item.status === 'NOT_STARTED'
      ? t('myCourses.start')
      : t('myCourses.continue');
  const muted = current ? '' : 'text-text-muted';
  const when =
    done && item.completedAt
      ? t('myCourses.completedOn', {
          date: formatDate(item.completedAt, { day: 'numeric', month: 'long' }),
        })
      : item.lastActivityAt
        ? dayAgo(item.lastActivityAt)
        : t(`myCourses.status.${item.status}`);

  return (
    <li className={cn('flex flex-col sm:flex-row', current && 'bg-highlight')}>
      <CourseThumbnail
        url={course.thumbnailUrl}
        subject={course.subject}
        seed={course.id}
        sizes="(min-width: 640px) 240px, 100vw"
        className="aspect-[16/7] shrink-0 sm:aspect-auto sm:min-h-40 sm:w-44 lg:w-60"
      />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-7 gap-y-4 p-4 sm:p-5">
        <div className="flex min-w-0 flex-1 basis-64 flex-col">
          <h2 className="text-[1.0625rem] leading-snug font-semibold">{course.title}</h2>
          <p className={cn('text-sm', muted)}>
            {course.tutor.displayName}, {t(`medium.${course.medium}`)}
          </p>
          {next && !done ? (
            <p className="mt-1.5 text-sm">{t('myCourses.nextLesson', { title: next })}</p>
          ) : null}
          {item.isUnpublished ? (
            <p className={cn('mt-1.5 text-sm', muted)}>{t('myCourses.unpublished')}</p>
          ) : null}
          <div className="mt-3 flex max-w-95 flex-col gap-2">
            <div className="flex justify-between gap-3 text-sm">
              <span data-numeric>
                {t('myCourses.progress', {
                  completed: item.lessonsCompleted,
                  total: item.lessonsTotal,
                })}
              </span>
              <span className={muted}>{when}</span>
            </div>
            <ProgressBar
              value={item.progressPercent}
              label={t('myCourses.progressLabel', { title: course.title })}
              className={current ? 'bg-text/20' : undefined}
            />
          </div>
        </div>
        <div className="flex w-full items-center gap-1 sm:w-auto sm:gap-2">
          <Button
            asChild
            variant="ghost"
            className={cn('max-sm:px-2', current && 'hover:bg-highlight-hover')}
          >
            <Link href={routes.courseProgress(course.id)}>
              {t('courseProgress.open')}
              <span className="sr-only">: {course.title}</span>
            </Link>
          </Button>
          <Button asChild variant={current ? 'primary' : 'outline'} className="flex-1 sm:flex-none">
            <Link href={routes.learn(course.id)}>
              {action}
              <span className="sr-only">: {course.title}</span>
            </Link>
          </Button>
          <CourseMenu
            item={item}
            onUnenrol={onUnenrol}
            className={cn(current && 'hover:bg-highlight-hover')}
          />
        </div>
      </div>
    </li>
  );
}

function CourseMenu({
  item,
  onUnenrol,
  className,
}: {
  item: MyCourseDto;
  onUnenrol: () => void;
  className?: string;
}) {
  const t = useTranslations('myCourses');
  const { course } = item;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('options', { title: course.title })}
          className={cn('-mr-2 shrink-0', className)}
        >
          <Ellipsis aria-hidden="true" className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link href={routes.course(course.slug)}>
            <BookOpen aria-hidden="true" />
            {t('viewCourse')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            onUnenrol();
          }}
        >
          <LogOut aria-hidden="true" />
          {t('unenrol')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SortControl({ value, onChange }: { value: Sort; onChange: (sort: Sort) => void }) {
  const t = useTranslations('myCourses');
  return (
    <div className="flex items-center justify-end gap-2.5">
      <label htmlFor="my-courses-sort" className="text-sm whitespace-nowrap text-text-muted">
        {t('sortLabel')}
      </label>
      <Select
        id="my-courses-sort"
        value={value}
        className="w-46"
        onChange={(event) => {
          onChange(event.target.value as Sort);
        }}
      >
        <option value="recent">{t('sortRecent')}</option>
        <option value="progress">{t('sortProgress')}</option>
        <option value="title">{t('sortTitle')}</option>
      </Select>
    </div>
  );
}

/** My courses (S-DASH-01): enrolled courses with progress, and unenrol (S-ENR-03). */
export function MyCourses({ subjects }: { subjects: readonly SubjectDto[] }) {
  const t = useTranslations('myCourses');
  const tc = useTranslations('common');
  const locale = useLocale();
  const enrolments = useEnrolmentsApi();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  // Until the student picks a tab: In progress, or All when nothing is in progress.
  const [chosenTab, setTab] = useState<Tab | null>(null);
  const [sort, setSort] = useState<Sort>('recent');
  const [leaving, setLeaving] = useState<MyCourseDto | null>(null);

  const key = queryKeys.myCourses(user?.id ?? '');
  // The pilot has a handful of courses per student: one page holds them all.
  const query = useMyCourses();
  const resume = useContinueLearning();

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
      <>
        <PageHeader title={t('title')} />
        <div className="flex flex-col gap-4" role="status" aria-label={tc('loading')}>
          <Skeleton className="h-11 w-72" />
          <Skeleton className="h-40 w-full rounded-card" />
          <Skeleton className="h-40 w-full rounded-card" />
        </div>
      </>
    );
  }

  if (query.isError) {
    return (
      <>
        <PageHeader title={t('title')} />
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void query.refetch()}>{tc('retry')}</Button>}
        />
      </>
    );
  }

  const items = query.data;
  const browse = (
    <Button asChild>
      <Link href={routes.courses}>{t('browse')}</Link>
    </Button>
  );

  if (items.length === 0) {
    return (
      <>
        <PageHeader title={t('title')} />
        <EmptyState title={t('emptyTitle')} description={t('emptyText')} action={browse} />
        <Section id="start-subject" title={t('emptySubjects')} className="gap-4">
          <SubjectStartLinks subjects={subjects} label={t('emptySubjects')} />
        </Section>
      </>
    );
  }

  const lessonsDone = items.reduce((sum, item) => sum + item.lessonsCompleted, 0);
  const lessonsTotal = items.reduce((sum, item) => sum + item.lessonsTotal, 0);
  // The one course to go on with, marked yellow wherever the sorting puts it.
  const currentId =
    items.find((item) => item.course.id === resume.data?.courseId && item.status !== 'COMPLETED')
      ?.course.id ?? items.find((item) => item.status !== 'COMPLETED')?.course.id;

  const sorted =
    sort === 'recent'
      ? items
      : items.toSorted((a, b) =>
          sort === 'progress'
            ? b.progressPercent - a.progressPercent || byRecentActivity(a, b)
            : a.course.title.localeCompare(b.course.title, locale),
        );
  const lists: Record<Tab, MyCourseDto[]> = {
    inProgress: sorted.filter((item) => item.status !== 'COMPLETED'),
    completed: sorted.filter((item) => item.status === 'COMPLETED'),
    all: sorted,
  };
  const empty: Record<Tab, { title: string; text: string }> = {
    inProgress: { title: t('emptyInProgressTitle'), text: t('emptyInProgressText') },
    completed: { title: t('emptyCompletedTitle'), text: t('emptyCompletedText') },
    all: { title: t('emptyTitle'), text: t('emptyText') },
  };
  const tab: Tab = chosenTab ?? (lists.inProgress.length > 0 ? 'inProgress' : 'all');
  const labels: Record<Tab, string> = {
    inProgress: t('tabInProgress'),
    completed: t('tabCompleted'),
    all: t('tabAll'),
  };

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('summary', { done: lessonsDone, total: lessonsTotal })}
      />
      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value as Tab);
        }}
        className="flex flex-col gap-5 md:-mt-2"
      >
        <TabsList aria-label={t('tabs')}>
          {(Object.keys(lists) as Tab[]).map((name) => (
            <TabsTrigger key={name} value={name} className="px-3.5">
              {labels[name]}
              <span className="text-xs font-normal text-text-muted" data-numeric>
                {lists[name].length}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
        {lists[tab].length > 1 ? <SortControl value={sort} onChange={setSort} /> : null}
        {(Object.keys(lists) as Tab[]).map((name) => (
          <TabsContent key={name} value={name} className="pt-0">
            {lists[name].length === 0 ? (
              <EmptyState
                title={empty[name].title}
                description={empty[name].text}
                action={name === 'completed' ? undefined : browse}
              />
            ) : (
              <ul className={rowsBox}>
                {lists[name].map((item) => (
                  <CourseRow
                    key={item.course.id}
                    item={item}
                    next={
                      resume.data?.courseId === item.course.id ? resume.data.lessonTitle : undefined
                    }
                    current={item.course.id === currentId}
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
      {items.some((item) => item.lessonsCompleted > 0) ? <FeedbackPrompt /> : null}

      <Dialog
        open={leaving !== null}
        onOpenChange={(open) => {
          if (!open && !unenrol.isPending) setLeaving(null);
        }}
      >
        <DialogContent closeLabel={tc('close')}>
          <DialogHeader>
            <DialogTitle>{t('unenrolTitle')}</DialogTitle>
            <DialogDescription>
              {t('unenrolText', { title: leaving?.course.title ?? '' })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={unenrol.isPending}
              onClick={() => {
                setLeaving(null);
              }}
            >
              {t('stay')}
            </Button>
            <Button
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
