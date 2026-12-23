'use client';

import { useAuth } from '@/api/auth';
import type { SubjectDto } from '@/api/catalog';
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { ProgressBar } from '@/ui/components/progress-bar';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  ChartNoAxesColumn,
  Check,
  EllipsisVertical,
  EyeOff,
  Play,
  PlayCircle,
  Trash2,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { subjectVisual } from '@/shared/lib/subject-visual';
import { useState, type ReactNode } from 'react';
import { FeedbackPrompt } from '@/components/feedback/feedback-prompt';
import { SubjectStartLinks } from '@/components/catalogue/home-dashboard';
import { byRecentActivity, useMyCourses } from '@/components/catalogue/home-queries';
import { queryKeys } from '@/api/query-keys';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { useEnrolmentsApi } from '@/api/enrolments';

type Tab = 'inProgress' | 'completed' | 'all';
type Sort = 'recent' | 'progress' | 'title';
const SORTS: readonly Sort[] = ['recent', 'progress', 'title'];

function LastStudied({ at }: { at: string }) {
  const t = useTranslations();
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const date = new Date(at);
  const when =
    now.getTime() - date.getTime() < 60_000
      ? t('relativeTime.justNow')
      : format.relativeTime(date, now);
  return <time dateTime={at}>{t('myCourses.lastStudied', { when })}</time>;
}

/** Last studied, else when it was finished or joined. */
function When({ item }: { item: MyCourseDto }) {
  const t = useTranslations('myCourses');
  const format = useFormatter();
  const day = (at: string) => format.dateTime(new Date(at), { day: 'numeric', month: 'long' });
  if (item.status === 'COMPLETED' && item.completedAt) {
    return (
      <time dateTime={item.completedAt}>{t('completedOn', { date: day(item.completedAt) })}</time>
    );
  }
  if (item.lastActivityAt) return <LastStudied at={item.lastActivityAt} />;
  return <time dateTime={item.enrolledAt}>{t('enrolledOn', { date: day(item.enrolledAt) })}</time>;
}

/** A tab with nothing in it: one quiet row, and for Completed the course nearest the end. */
function TabEmpty({
  title,
  text,
  closest,
  action,
  icon: Icon,
}: {
  title: string;
  text: string;
  icon: LucideIcon;
  closest?: MyCourseDto;
  action?: ReactNode;
}) {
  const t = useTranslations('myCourses');
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface shadow-soft">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center md:px-6">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent-dark"
        >
          <Icon className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="font-semibold">{title}</h2>
          <p className="text-sm text-text-muted">{text}</p>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {closest ? (
        <div className="flex flex-col gap-3 border-t border-border bg-surface-muted/60 px-5 py-4 sm:flex-row sm:items-center md:px-6">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <p className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
              {t('closestTitle')}
            </p>
            <p className="truncate font-semibold">{closest.course.title}</p>
            <div className="flex items-center gap-3">
              <span className="h-1.5 max-w-xs flex-1 overflow-hidden rounded-full bg-border">
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{ width: `${String(Math.round(closest.progressPercent))}%` }}
                />
              </span>
              <span className="text-sm whitespace-nowrap text-text-muted tabular-nums">
                {t('closestLessons', {
                  completed: closest.lessonsCompleted,
                  total: closest.lessonsTotal,
                })}
              </span>
            </div>
          </div>
          <Button asChild className="shrink-0">
            <Link href={routes.learn(closest.course.id)}>
              <PlayCircle aria-hidden="true" className="size-4" />
              {t('continue')}
            </Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function CourseRow({ item, onUnenrol }: { item: MyCourseDto; onUnenrol: () => void }) {
  const t = useTranslations();
  const { course } = item;
  const done = item.status === 'COMPLETED';
  const action = done
    ? t('myCourses.review')
    : item.status === 'NOT_STARTED'
      ? t('myCourses.start')
      : t('myCourses.continue');
  const badgeTone = done ? 'success' : item.status === 'IN_PROGRESS' ? 'primary' : 'neutral';
  const visual = subjectVisual(course.subject.code);
  const Icon = visual.icon;

  return (
    <li className="group flex flex-col gap-4 rounded-card border border-border bg-surface p-4 transition-[box-shadow,border-color] duration-200 ease-calm hover:border-border-strong hover:shadow-raised sm:grid sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-5 sm:p-3.5 lg:grid-cols-[17rem_minmax(0,1fr)_auto] lg:gap-6">
      <Link
        href={routes.learn(course.id)}
        tabIndex={-1}
        aria-hidden="true"
        className="relative hidden self-start overflow-hidden rounded-control sm:block"
      >
        <CourseThumbnail url={course.thumbnailUrl} subject={course.subject} sizes="272px" />
        <span className="absolute inset-0 m-auto flex size-12 items-center justify-center rounded-full bg-white text-primary shadow-raised transition-transform duration-200 ease-calm group-hover:scale-105">
          <Play className="ml-0.5 size-4 fill-current" />
        </span>
        {done ? (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white py-0.5 pr-2.5 pl-1.5 text-[0.8125rem] font-semibold text-success">
            <Check className="size-3.5" strokeWidth={2.6} />
            {t('myCourses.status.COMPLETED')}
          </span>
        ) : null}
      </Link>

      <div className="flex min-w-0 flex-col gap-2 sm:py-1">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={cn(
              'flex size-12 shrink-0 items-center justify-center rounded-control text-white sm:hidden',
              visual.className,
            )}
          >
            <Icon className="size-6" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Badge tone={badgeTone} className="text-[0.8125rem]">
                {t(`myCourses.status.${item.status}`)}
              </Badge>
              <span className="text-[0.8125rem] text-text-muted">
                <When item={item} />
              </span>
            </div>
            <h2 className="text-base leading-snug font-semibold sm:text-lg">
              <Link href={routes.learn(course.id)} className="hover:text-primary-hover">
                {course.title}
              </Link>
            </h2>
          </div>
          <CourseMenu item={item} onUnenrol={onUnenrol} className="-mt-1 -mr-1 lg:hidden" />
        </div>
        <p className="flex min-w-0 items-center gap-2 text-sm text-text-muted">
          <TutorAvatar name={course.tutor.displayName} photoUrl={course.tutor.photoUrl} size="xs" />
          <span className="truncate font-medium text-text">{course.tutor.displayName}</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">{t(`medium.${course.medium}`)}</span>
        </p>
        {item.isUnpublished ? (
          <p className="flex items-center gap-1.5 text-sm text-text-muted">
            <EyeOff aria-hidden="true" className="size-4 shrink-0" />
            {t('myCourses.unpublished')}
          </p>
        ) : null}
        <div className="mt-auto flex items-center gap-3 pt-1 lg:max-w-[32rem]">
          <ProgressBar
            value={item.progressPercent}
            label={t('myCourses.progressLabel', { title: course.title })}
            className={done ? '[&>div]:bg-success' : undefined}
          />
          <span className="text-sm whitespace-nowrap text-text-muted" data-numeric>
            <strong className="font-semibold text-text">
              {t('myCourses.percent', { percent: Math.round(item.progressPercent) })}
            </strong>
            {' · '}
            {t('myCourses.progress', {
              completed: item.lessonsCompleted,
              total: item.lessonsTotal,
            })}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:flex sm:justify-end lg:col-span-1 lg:flex-col lg:items-end lg:justify-between lg:py-0.5">
        <CourseMenu item={item} onUnenrol={onUnenrol} className="hidden lg:inline-flex" />
        <div className="contents lg:flex lg:gap-2">
          <Button asChild variant="outline" className="lg:border-transparent lg:bg-transparent">
            <Link href={routes.courseProgress(course.id)}>{t('courseProgress.open')}</Link>
          </Button>
          <Button asChild variant={done ? 'outline' : 'primary'}>
            <Link href={routes.learn(course.id)}>
              <PlayCircle aria-hidden="true" className="size-4" />
              {action}
            </Link>
          </Button>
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
  const tp = useTranslations('courseProgress');
  const { course } = item;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('options', { title: course.title })}
          className={cn('shrink-0 text-text-muted', className)}
        >
          <EllipsisVertical aria-hidden="true" className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link href={routes.courseProgress(course.id)}>
            <ChartNoAxesColumn aria-hidden="true" className="size-4 text-text-muted" />
            {tp('open')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={routes.course(course.slug)}>
            <BookOpen aria-hidden="true" className="size-4 text-text-muted" />
            {t('viewCourse')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-danger"
          onSelect={() => {
            onUnenrol();
          }}
        >
          <Trash2 aria-hidden="true" className="size-4" />
          {t('unenrol')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SummaryStat({
  icon: Icon,
  value,
  label,
  tone = 'primary',
}: {
  icon: LucideIcon;
  value: ReactNode;
  label: string;
  tone?: 'primary' | 'accent';
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-control',
          tone === 'accent' ? 'bg-accent-soft text-accent-dark' : 'bg-primary-soft text-primary',
        )}
      >
        <Icon className="size-5" />
      </span>
      <dl className="flex flex-col-reverse leading-tight">
        <dt className="text-[0.8125rem] text-text-muted">{label}</dt>
        <dd className="text-lg font-semibold" data-numeric>
          {value}
        </dd>
      </dl>
    </div>
  );
}

function Summary({ items }: { items: MyCourseDto[] }) {
  const t = useTranslations('myCourses');
  const done = items.reduce((sum, item) => sum + item.lessonsCompleted, 0);
  const total = items.reduce((sum, item) => sum + item.lessonsTotal, 0);
  const completed = items.filter((item) => item.status === 'COMPLETED').length;
  return (
    <>
      <p className="text-text-muted sm:hidden">
        {items.length} {t('summaryCourses', { count: items.length })} ·{' '}
        {t('summaryLessons', { done, total })} {t('summaryLessonsLabel')}
      </p>
      <section
        aria-label={t('summaryLabel')}
        className="hidden gap-7 rounded-card border border-border bg-background px-5 py-3.5 sm:flex lg:shrink-0"
      >
        <SummaryStat
          icon={BookOpen}
          value={items.length}
          label={t('summaryCourses', { count: items.length })}
        />
        <SummaryStat
          icon={PlayCircle}
          value={t('summaryLessons', { done, total })}
          label={t('summaryLessonsLabel')}
        />
        <SummaryStat icon={Trophy} tone="accent" value={completed} label={t('summaryCompleted')} />
      </section>
    </>
  );
}

function SortControl({ value, onChange }: { value: Sort; onChange: (sort: Sort) => void }) {
  const t = useTranslations('myCourses');
  const labels: Record<Sort, string> = {
    recent: t('sortRecent'),
    progress: t('sortProgress'),
    title: t('sortTitle'),
  };
  return (
    <div className="flex items-center gap-2 text-sm text-text-muted">
      <span id="my-courses-sort" className="hidden md:inline">
        {t('sortLabel')}
      </span>
      <div
        role="group"
        aria-labelledby="my-courses-sort"
        className="inline-flex rounded-control bg-surface-muted p-[3px]"
      >
        {SORTS.map((sort) => (
          <button
            key={sort}
            type="button"
            aria-pressed={value === sort}
            onClick={() => {
              onChange(sort);
            }}
            className={cn(
              'inline-flex min-h-9 items-center rounded-[6px] px-3 font-medium whitespace-nowrap transition-colors',
              value === sort
                ? 'bg-surface text-text shadow-[0_1px_2px_rgb(11_18_32/0.08),0_0_0_1px_rgb(11_18_32/0.04)]'
                : 'hover:text-text',
            )}
          >
            {labels[sort]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** White band at the top: title, lead and, once loaded, the summary and tabs. */
function Band({ aside, children }: { aside?: ReactNode; children?: ReactNode }) {
  const t = useTranslations('myCourses');
  return (
    <section className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-col px-4 pt-7 md:px-6 md:pt-11">
        <div className="flex flex-col gap-4 pb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8 md:pb-7">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] md:text-[2.5rem]">
              {t('title')}
            </h1>
            <p className="max-w-xl text-text-muted md:text-[1.0625rem]">{t('lead')}</p>
          </div>
          {aside}
        </div>
        {children}
      </div>
    </section>
  );
}

/** My Courses (S-DASH-01): enrolled courses with progress, and unenrol (S-ENR-03). */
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

  const content = 'mx-auto flex max-w-[1200px] flex-col px-4 py-6 md:px-6 md:py-8';

  if (query.isPending) {
    return (
      <>
        <Band aside={<Skeleton className="hidden h-[4.25rem] w-[26rem] rounded-card sm:block" />}>
          <Skeleton className="mb-3 h-8 w-72" />
        </Band>
        <div className={cn(content, 'gap-4')} role="status" aria-label={tc('loading')}>
          <Skeleton className="h-44 w-full rounded-card" />
          <Skeleton className="h-44 w-full rounded-card" />
        </div>
      </>
    );
  }

  if (query.isError) {
    return (
      <>
        <Band />
        <div className={content}>
          <ErrorState
            title={t('loadError')}
            action={<Button onClick={() => void query.refetch()}>{tc('retry')}</Button>}
          />
        </div>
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
        <Band />
        <div className={content}>
          <section className="flex flex-col gap-5 rounded-card border border-border bg-surface p-6 md:flex-row md:items-center md:gap-7 md:p-9">
            <span
              aria-hidden="true"
              className="flex size-16 shrink-0 items-center justify-center rounded-[18px] bg-primary-soft text-primary md:size-[4.5rem]"
            >
              <BookOpen className="size-8" strokeWidth={1.8} />
            </span>
            <div className="flex flex-1 flex-col gap-1.5">
              <h2 className="text-xl font-semibold">{t('emptyTitle')}</h2>
              <p className="text-text-muted">{t('emptyText')}</p>
              <div className="mt-3">
                <SubjectStartLinks subjects={subjects} label={t('emptySubjects')} />
              </div>
            </div>
            <div className="shrink-0">{browse}</div>
          </section>
        </div>
      </>
    );
  }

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
      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value as Tab);
        }}
      >
        <Band aside={<Summary items={items} />}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <TabsList aria-label={t('tabs')} className="-mx-4 px-4 shadow-none sm:mx-0 sm:px-0">
              {(Object.keys(lists) as Tab[]).map((name) => (
                <TabsTrigger key={name} value={name} className="group/tab min-h-12 px-3.5">
                  {labels[name]}
                  <span
                    className="inline-flex h-5 min-w-[1.375rem] items-center justify-center rounded-full bg-surface-muted px-1.5 text-xs font-semibold text-text-muted group-data-[state=active]/tab:bg-primary-soft group-data-[state=active]/tab:text-primary"
                    data-numeric
                  >
                    {lists[name].length}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
            {items.length > 1 ? (
              <div className="pb-3 sm:pb-0">
                <SortControl value={sort} onChange={setSort} />
              </div>
            ) : null}
          </div>
        </Band>
        <div className={content}>
          {(Object.keys(lists) as Tab[]).map((name) => (
            <TabsContent key={name} value={name} className="pt-0">
              {lists[name].length === 0 ? (
                <TabEmpty
                  icon={
                    name === 'completed' ? Trophy : name === 'inProgress' ? PlayCircle : BookOpen
                  }
                  title={empty[name].title}
                  text={empty[name].text}
                  closest={
                    name === 'completed'
                      ? lists.inProgress.toSorted(
                          (a, b) => b.progressPercent - a.progressPercent,
                        )[0]
                      : undefined
                  }
                  action={name === 'completed' ? undefined : browse}
                />
              ) : (
                <ul className="flex flex-col gap-3 md:gap-4">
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
          {/* Ask for pilot feedback once the student has studied something. */}
          {items.some((item) => item.lessonsCompleted > 0) ? (
            <FeedbackPrompt className="mt-12" />
          ) : null}
        </div>
      </Tabs>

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
