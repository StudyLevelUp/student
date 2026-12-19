import type { CourseCardDto, SubjectDto } from '@/api/catalog';
import { SubjectThumbnail } from '@/shared/components/subject-thumbnail';
import { subjectName } from '@/shared/lib/format';
import { Link } from '@/i18n/navigation';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/ui/components/accordion';
import { Button } from '@/ui/components/button';
import { ArrowRight, Languages, ListTree, ShieldCheck, Smartphone } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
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
        <h2 id={id} className="text-3xl font-bold tracking-tight md:text-4xl">
          {title}
        </h2>
        {lead ? <p className="text-lg text-text-muted">{lead}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** One tile per subject, each opening the catalogue filtered to it. */
export async function SubjectsSection({ subjects }: { subjects: readonly SubjectDto[] }) {
  if (subjects.length === 0) return null;
  const t = await getTranslations('landing.subjects');
  const locale = await getLocale();
  return (
    <section aria-labelledby="subjects-title" className="border-y border-border bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-4 py-16 md:px-6 md:py-24">
        <SectionHeading id="subjects-title" title={t('title')} lead={t('lead')} />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <li key={subject.id}>
              <Link
                href={`/courses?subject=${String(subject.id)}`}
                aria-label={`${subjectName(subject, locale)}: ${t('view')}`}
                className="group block overflow-hidden rounded-card border border-border transition-[box-shadow,transform] duration-200 ease-calm hover:-translate-y-0.5 hover:shadow-raised"
              >
                <div className="aspect-[16/9]">
                  <SubjectThumbnail subject={subject} />
                </div>
                <span className="flex items-center justify-between gap-2 bg-surface px-4 py-3 text-sm font-semibold text-primary">
                  {t('view')}
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 transition-transform group-hover:translate-x-0.5"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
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
      className="mx-auto flex max-w-[1200px] flex-col gap-10 px-4 py-16 md:px-6 md:py-24"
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
      <CourseGrid courses={courses.slice(0, 3)} />
    </section>
  );
}

const TRUST = [
  { key: 'verified', icon: ShieldCheck },
  { key: 'syllabus', icon: ListTree },
  { key: 'language', icon: Languages },
  { key: 'phone', icon: Smartphone },
] as const;

/** Why a student can rely on Sisu: four facts, no claims we cannot show. */
export async function TrustSection() {
  const t = await getTranslations('landing.trust');
  return (
    <section aria-labelledby="trust-title" className="border-y border-border bg-surface">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-16 md:px-6 md:py-24 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-16">
        <h2 id="trust-title" className="text-3xl font-bold tracking-tight md:text-4xl">
          {t('title')}
        </h2>
        <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {TRUST.map(({ key, icon: Icon }) => (
            <li key={key} className="flex flex-col gap-3 border-t-2 border-text pt-5">
              <Icon aria-hidden="true" className="size-6 text-primary" strokeWidth={1.75} />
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
      <h2 id="faq-title" className="text-3xl font-bold tracking-tight md:text-4xl">
        {t('title')}
      </h2>
      <Accordion
        type="single"
        collapsible
        defaultValue="free"
        className="rounded-card border border-border bg-surface px-5"
      >
        {FAQ.map((key) => (
          <AccordionItem key={key} value={key}>
            <AccordionTrigger className="py-4 text-base md:text-lg">
              {t(`${key}Q`)}
            </AccordionTrigger>
            <AccordionContent className="pb-5 leading-relaxed text-text-muted">
              {t(`${key}A`)}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

/** Closing band: back on the exercise-book grid, with the two actions. */
export async function ClosingCta() {
  const t = await getTranslations('landing.cta');
  return (
    <section aria-labelledby="cta-title" className="bg-primary-hover graph-paper text-on-primary">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-16 md:flex-row md:items-end md:justify-between md:px-6 md:py-20">
        <div className="flex max-w-xl flex-col gap-3">
          <h2
            id="cta-title"
            className="text-3xl font-extrabold tracking-tight text-on-primary md:text-5xl md:leading-tight"
          >
            {t('title')}
          </h2>
          <p className="text-lg text-white/80">{t('text')}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" className="bg-surface text-primary-hover hover:bg-primary-soft">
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
