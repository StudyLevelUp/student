import type { CourseCardDto, SubjectDto } from '@/api/catalog';
import { TutorAvatar } from '@/shared/components/tutor-avatar';
import { subjectName } from '@/shared/lib/format';
import { subjectVisual } from '@/shared/lib/subject-visual';
import { Link } from '@/i18n/navigation';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/ui/components/accordion';
import { Button } from '@/ui/components/button';
import { cn } from '@/ui/lib/utils';
import { ArrowRight, Languages, PlayCircle, Smartphone, Star } from 'lucide-react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { CourseGrid } from '@/components/catalogue/course-card';

function SectionHeading({
  id,
  title,
  lead,
  action,
}: {
  id: string;
  title: string;
  lead?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex max-w-2xl flex-col gap-3">
        <h2 id={id} className="text-3xl font-semibold tracking-[-0.025em] md:text-[2.125rem]">
          {title}
        </h2>
        {lead ? <p className="text-lg text-text-muted">{lead}</p> : null}
      </div>
      {action}
    </div>
  );
}

const linkArrow =
  'group inline-flex items-center gap-1.5 self-start font-semibold text-primary hover:text-primary-hover';

/**
 * The subjects as one quiet strip: each name in the visitor's language with
 * the other language beside it, each opening the catalogue filtered to it.
 */
export async function SubjectsSection({ subjects }: { subjects: readonly SubjectDto[] }) {
  if (subjects.length === 0) return null;
  const t = await getTranslations('landing.subjects');
  const locale = await getLocale();
  const other = locale === 'en' ? 'si' : 'en';
  return (
    <section aria-labelledby="subjects-title" className="border-y border-border bg-background">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 py-7 md:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <h2 id="subjects-title" className="text-sm font-normal tracking-normal text-text-muted">
          {t('strip')}
        </h2>
        <ul className="flex flex-wrap gap-x-8 gap-y-2">
          {subjects.map((subject) => {
            const { icon: Icon } = subjectVisual(subject.code);
            return (
              <li key={subject.id}>
                <Link
                  href={`/courses?subject=${String(subject.id)}`}
                  aria-label={`${subjectName(subject, locale)}: ${t('view')}`}
                  className="group inline-flex min-h-11 items-center gap-2 rounded-control font-semibold text-text hover:text-primary"
                >
                  <Icon
                    aria-hidden="true"
                    className="size-4 text-text-muted group-hover:text-primary"
                  />
                  {subjectName(subject, locale)}
                  <span className="text-sm font-normal text-text-muted">
                    {subjectName(subject, other)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function FeatureRow({
  id,
  title,
  text,
  link,
  visual,
  flip = false,
}: {
  id: string;
  title: string;
  text: string;
  link: React.ReactNode;
  visual: React.ReactNode;
  flip?: boolean;
}) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-18">
      <div className={cn('motion-reveal flex flex-col gap-4', flip && 'lg:order-2')}>
        <h2
          id={id}
          className="max-w-[18ch] text-3xl leading-tight font-semibold tracking-[-0.03em] md:text-4xl"
        >
          {title}
        </h2>
        <p className="max-w-[46ch] text-lg leading-relaxed text-text-muted">{text}</p>
        {link}
      </div>
      <div className="motion-reveal rounded-[16px] border border-border bg-background p-5 md:p-7">
        {visual}
      </div>
    </div>
  );
}

const UNITS = [
  { key: 'unit1', done: 3, doing: 0 },
  { key: 'unit2', done: 1, doing: 1 },
  { key: 'unit3', done: 0, doing: 0 },
] as const;

/** Distinct teachers of the given courses, best-rated course first. */
function teachersOf(courses: readonly CourseCardDto[]): CourseCardDto[] {
  const seen = new Set<string>();
  return courses.filter((course) => {
    if (seen.has(course.tutor.id)) return false;
    seen.add(course.tutor.id);
    return true;
  });
}

/**
 * What makes Uniwings different, one idea per row: past-paper questions in the
 * lesson, the syllabus, and the teachers. The teachers are real ones, from the
 * top-rated courses.
 */
export async function FeatureRows({ courses }: { courses: readonly CourseCardDto[] }) {
  const t = await getTranslations('landing');
  const tPlayer = await getTranslations('player');
  const locale = await getLocale();
  const format = await getFormatter();
  const teachers = teachersOf(courses).slice(0, 2);

  return (
    <section className="mx-auto flex max-w-[1200px] flex-col gap-20 px-4 py-16 md:gap-28 md:px-6 md:py-28">
      <FeatureRow
        id="feature-past-papers"
        title={t('features.pastPaperTitle')}
        text={t('features.pastPaperText')}
        link={
          <a href="#how-title" className={linkArrow}>
            {t('features.pastPaperLink')}
            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform group-hover:translate-x-0.5"
            />
          </a>
        }
        visual={
          <div aria-hidden="true" className="flex flex-col gap-4">
            <div className="flex items-center gap-3 rounded-control bg-stage px-3.5 py-3 text-xs text-white">
              <PlayCircle className="size-4 shrink-0" />
              <span className="relative h-1 flex-1 rounded-full bg-white/25">
                <span className="absolute inset-y-0 left-0 w-[45%] rounded-full bg-white" />
                <span className="absolute -top-[3px] left-[43%] h-2.5 w-[3px] rounded-sm bg-accent" />
              </span>
              <span data-numeric>{t('how.demo.time')}</span>
            </div>
            <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-semibold text-accent-dark">
                  {t('preview.tag')}
                </span>
                <span className="text-text-muted" data-numeric>
                  {t('preview.appears')}
                </span>
              </div>
              <p className="leading-relaxed">{t('how.demo.question')}</p>
              <span className="inline-flex items-center gap-1.5 self-start rounded-control bg-primary-soft px-3 py-1.5 text-sm font-semibold text-primary-hover">
                <PlayCircle className="size-4" />
                {tPlayer('jumpToExplanation')}
              </span>
            </div>
          </div>
        }
      />

      <FeatureRow
        id="feature-syllabus"
        flip
        title={t('features.syllabusTitle')}
        text={t('trust.syllabusText')}
        link={
          <Link href="/courses" className={linkArrow}>
            {t('features.syllabusLink')}
            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        }
        visual={
          <div aria-hidden="true" className="flex flex-col gap-5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <strong className="font-semibold">{t('how.demo.course')}</strong>
              <span className="text-text-muted">{t('how.sample')}</span>
            </div>
            {UNITS.map((unit) => (
              <div key={unit.key} className="flex flex-col gap-2">
                <span className="text-sm">{t(`how.demo.${unit.key}`)}</span>
                <div className="grid grid-cols-3 gap-1">
                  {[0, 1, 2].map((part) => (
                    <span
                      key={part}
                      className={cn(
                        'motion-fill h-2.5 rounded-[3px]',
                        part < unit.done
                          ? 'bg-primary'
                          : part < unit.done + unit.doing
                            ? 'bg-[#8fa3e6]'
                            : 'bg-surface-muted',
                      )}
                    />
                  ))}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-[3px] bg-primary" />
                {t('features.done')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-[3px] bg-[#8fa3e6]" />
                {t('features.inProgress')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-[3px] border border-border-strong bg-surface-muted" />
                {t('features.notStarted')}
              </span>
            </div>
          </div>
        }
      />

      <FeatureRow
        id="feature-teachers"
        title={t('features.teachersTitle')}
        text={t('trust.verifiedText')}
        link={
          <a href="#courses-title" className={linkArrow}>
            {t('features.teachersLink')}
            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform group-hover:translate-x-0.5"
            />
          </a>
        }
        visual={
          teachers.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {teachers.map((course) => (
                <li key={course.tutor.id}>
                  <Link
                    href={`/tutors/${course.tutor.id}`}
                    className="flex items-center gap-4 rounded-card border border-border bg-surface p-4 transition-colors hover:border-border-strong"
                  >
                    <TutorAvatar
                      name={course.tutor.displayName}
                      photoUrl={course.tutor.photoUrl}
                      size="sm"
                    />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <strong className="truncate font-semibold">{course.tutor.displayName}</strong>
                      <span className="truncate text-sm text-text-muted">{course.title}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end text-sm">
                      <span className="text-text-muted">{subjectName(course.subject, locale)}</span>
                      {course.ratingCount > 0 ? (
                        <span className="inline-flex items-center gap-1 font-semibold" data-numeric>
                          <Star aria-hidden="true" className="size-3.5 fill-accent text-accent" />
                          <span className="sr-only">
                            {t('features.rating', {
                              rating: format.number(course.averageRating, {
                                maximumFractionDigits: 1,
                              }),
                              count: course.ratingCount,
                            })}
                          </span>
                          <span aria-hidden="true">
                            {format.number(course.averageRating, { maximumFractionDigits: 1 })}{' '}
                            <span className="font-normal text-text-muted">
                              ({course.ratingCount})
                            </span>
                          </span>
                        </span>
                      ) : (
                        <span className="text-text-muted">{t('features.noRating')}</span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div aria-hidden="true" className="flex flex-col gap-3">
              {[0, 1].map((row) => (
                <div
                  key={row}
                  className="flex items-center gap-4 rounded-card border border-border bg-surface p-4"
                >
                  <span className="size-11 rounded-full bg-primary-soft" />
                  <span className="flex flex-1 flex-col gap-2">
                    <span className="h-3 w-2/5 rounded bg-surface-muted" />
                    <span className="h-2.5 w-3/5 rounded bg-surface-muted" />
                  </span>
                </div>
              ))}
            </div>
          )
        }
      />
    </section>
  );
}

/** The three best-rated published courses. */
export async function TopCoursesSection({ courses }: { courses: readonly CourseCardDto[] }) {
  if (courses.length === 0) return null;
  const t = await getTranslations('landing.courses');
  return (
    <section
      aria-labelledby="courses-title"
      className="mx-auto flex max-w-[1200px] scroll-mt-20 flex-col gap-10 px-4 py-16 md:px-6 md:py-24"
    >
      <SectionHeading
        id="courses-title"
        title={t('title')}
        action={
          <Button asChild variant="outline" className="self-start md:self-auto">
            <Link href="/courses">
              {t('browseAll')}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        }
      />
      <div className="motion-reveal">
        <CourseGrid courses={courses.slice(0, 3)} />
      </div>
    </section>
  );
}

const TRUST = [
  { key: 'language', icon: Languages },
  { key: 'phone', icon: Smartphone },
] as const;

/**
 * Two more facts a student can rely on: their language, and their phone.
 * (Verified teachers and the syllabus have their own rows above.)
 */
export async function TrustSection() {
  const t = await getTranslations('landing.trust');
  return (
    <section aria-labelledby="trust-title" className="border-y border-border bg-background">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-16 md:px-6 md:py-20 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-16">
        <h2
          id="trust-title"
          className="text-3xl font-semibold tracking-[-0.025em] md:text-[2.125rem]"
        >
          {t('title')}
        </h2>
        <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {TRUST.map(({ key, icon: Icon }) => (
            <li key={key} className="motion-reveal flex flex-col gap-3">
              <span className="inline-flex size-10 items-center justify-center rounded-control bg-primary-soft">
                <Icon aria-hidden="true" className="size-5 text-primary" strokeWidth={1.75} />
              </span>
              <h3 className="text-lg font-semibold">{t(`${key}Title`)}</h3>
              <p className="leading-relaxed text-text-muted">{t(`${key}Text`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const FAQ = ['free', 'account', 'subjects', 'teachers', 'device'] as const;

export async function FaqSection() {
  const t = await getTranslations('landing.faq');
  return (
    <section
      aria-labelledby="faq-title"
      className="mx-auto grid max-w-[1200px] gap-8 px-4 py-16 md:px-6 md:py-24 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-16"
    >
      <h2 id="faq-title" className="text-3xl font-semibold tracking-[-0.025em] md:text-[2.125rem]">
        {t('title')}
      </h2>
      <Accordion type="single" collapsible defaultValue="free" className="border-t border-border">
        {FAQ.map((key) => (
          <AccordionItem key={key} value={key}>
            <AccordionTrigger className="py-5 text-base font-semibold md:text-lg">
              {t(`${key}Q`)}
            </AccordionTrigger>
            <AccordionContent className="max-w-[62ch] pb-5 leading-relaxed text-text-muted">
              {t(`${key}A`)}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

/** Closing band in sapphire, with the two actions. */
export async function ClosingCta() {
  const t = await getTranslations('landing.cta');
  return (
    <section aria-labelledby="cta-title" className="bg-primary text-on-primary">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-16 md:flex-row md:items-center md:justify-between md:px-6 md:py-20">
        <div className="flex max-w-xl flex-col gap-3">
          <h2
            id="cta-title"
            className="text-3xl font-semibold tracking-[-0.03em] text-on-primary md:text-[2.5rem] md:leading-tight"
          >
            {t('title')}
          </h2>
          <p className="text-lg text-white/80">{t('text')}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" className="bg-surface text-primary hover:bg-primary-soft">
            <Link href="/register">{t('register')}</Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="border-white/40 bg-transparent text-on-primary hover:border-white hover:bg-white/10"
          >
            <Link href="/courses">{t('browse')}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
