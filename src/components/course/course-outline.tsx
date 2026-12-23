'use client';

import type { CourseDetailDto } from '@/api/catalog';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/ui/components/accordion';
import { Badge } from '@/ui/components/badge';
import { Link } from '@/i18n/navigation';
import { ClipboardCheck, Lock, PlayCircle, VideoOff } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Duration } from '@/components/common/duration';
import { splitClock, syllabusTitle } from '@/shared/lib/format';
import { routes } from '@/lib/routes';
import { useEnrolment } from './enrolment-context';
import { FreePreviewButton } from './preview-player';

type Lesson = CourseDetailDto['outline'][number]['subunits'][number]['lessons'][number];

function LessonRow({
  lesson,
  canPreview,
  href,
}: {
  lesson: Lesson;
  canPreview: boolean;
  /** Set when the student is enrolled: the title opens the lesson. */
  href: string | null;
}) {
  const t = useTranslations();
  const clock = lesson.durationSeconds ? splitClock(lesson.durationSeconds) : null;
  const Icon = !lesson.hasVideo ? VideoOff : lesson.isLocked ? Lock : PlayCircle;

  return (
    <li className="flex min-h-12 items-center gap-3 py-2">
      <Icon
        aria-hidden="true"
        className={
          lesson.isLocked ? 'size-5 shrink-0 text-text-muted' : 'size-5 shrink-0 text-primary'
        }
      />
      {/* Title first; the preview button wraps under it on narrow screens. */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="min-w-0 flex-[1_1_12rem]">
          {href ? (
            <Link href={href} className="font-medium text-primary hover:underline">
              {lesson.title}
            </Link>
          ) : (
            lesson.title
          )}
          {lesson.isLocked ? <span className="sr-only"> ({t('course.locked')})</span> : null}
          {!lesson.hasVideo ? (
            <span className="block text-sm text-text-muted">{t('course.noVideo')}</span>
          ) : null}
        </span>
        {canPreview && lesson.isFreePreview && lesson.hasVideo ? (
          <FreePreviewButton lessonId={lesson.id} title={lesson.title} />
        ) : null}
      </div>
      {clock ? (
        <span className="w-12 text-right text-sm text-text-muted tabular-nums">
          {t('duration.clock', clock)}
        </span>
      ) : null}
    </li>
  );
}

/**
 * Course content (S-CRS-04): units → subunits → lessons, locked until the
 * student enrols, with free previews playable by anyone. Then the quizzes.
 */
export function CourseOutline({ quizzes }: { quizzes: CourseDetailDto['quizzes'] }) {
  const t = useTranslations('course');
  const locale = useLocale();
  const { courseId, outline, isEnrolled, isPaid, canRejoin } = useEnrolment();
  const lessonCount = outline.reduce(
    (sum, unit) =>
      sum + unit.subunits.reduce((inner, subunit) => inner + subunit.lessons.length, 0),
    0,
  );
  const [openUnits, setOpenUnits] = useState<string[]>(outline[0] ? [outline[0].id] : []);
  const allOpen = outline.length > 0 && openUnits.length === outline.length;

  return (
    <section aria-labelledby="course-content" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="course-content"
          className="scroll-mt-32 text-xl font-semibold tracking-[-0.02em] md:text-[1.375rem]"
        >
          {t('contentTitle')}
        </h2>
        {outline.length > 0 ? (
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-text-muted">
            {t('contentSummary', { units: outline.length, lessons: lessonCount })}
            {outline.length > 1 ? (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setOpenUnits(allOpen ? [] : outline.map((unit) => unit.id));
                  }}
                  className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline md:min-h-8"
                >
                  {allOpen ? t('collapseAll') : t('expandAll')}
                </button>
              </>
            ) : null}
          </p>
        ) : null}
      </div>

      {outline.length === 0 ? (
        <p className="rounded-card bg-surface-muted px-4 py-3 text-text-muted">
          {t('contentEmpty')}
        </p>
      ) : (
        <>
          {!isEnrolled ? (
            <p className="flex items-center gap-2 rounded-control bg-accent-soft px-3.5 py-2.5 text-sm text-accent-dark">
              <Lock aria-hidden="true" className="size-4 shrink-0" />
              {canRejoin ? t('lockedHintRejoin') : isPaid ? t('lockedHintPaid') : t('lockedHint')}
            </p>
          ) : null}
          <Accordion
            type="multiple"
            value={openUnits}
            onValueChange={setOpenUnits}
            className="overflow-hidden rounded-card border border-border bg-surface"
          >
            {outline.map((unit, index) => {
              const lessons = unit.subunits.flatMap((subunit) => subunit.lessons);
              const seconds = lessons.reduce(
                (sum, lesson) => sum + (lesson.durationSeconds ?? 0),
                0,
              );
              const open = openUnits.includes(unit.id);
              return (
                <AccordionItem key={unit.id} value={unit.id}>
                  <AccordionTrigger className="gap-3.5 px-4 py-3.5 md:px-[18px]">
                    <span
                      aria-hidden="true"
                      className={
                        open
                          ? 'inline-flex size-9 shrink-0 items-center justify-center rounded-control bg-primary-soft text-sm font-semibold text-primary'
                          : 'inline-flex size-9 shrink-0 items-center justify-center rounded-control bg-surface-muted text-sm font-semibold text-text-muted'
                      }
                      data-numeric
                    >
                      {index + 1}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      {unit.syllabusUnit ? (
                        <span className="text-xs font-normal text-text-muted md:text-[0.8125rem]">
                          {unit.syllabusUnit.code} · {syllabusTitle(unit.syllabusUnit, locale)}
                        </span>
                      ) : null}
                      <span className="font-semibold">{unit.title}</span>
                    </span>
                    <span className="hidden shrink-0 text-[0.8125rem] font-normal text-text-muted sm:inline">
                      {t('unitLessons', { count: lessons.length })}
                      {seconds > 0 ? (
                        <>
                          {' · '}
                          <Duration seconds={seconds} />
                        </>
                      ) : null}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="flex flex-col gap-3 px-4 md:pr-[18px] md:pl-[68px]">
                    {unit.subunits.map((subunit) => (
                      <div key={subunit.id}>
                        <h3 className="text-sm font-semibold text-text-muted">{subunit.title}</h3>
                        <ul className="divide-y divide-border">
                          {subunit.lessons.map((lesson) => (
                            <LessonRow
                              key={lesson.id}
                              lesson={lesson}
                              canPreview={!isEnrolled}
                              href={isEnrolled ? routes.lesson(courseId, lesson.id) : null}
                            />
                          ))}
                        </ul>
                      </div>
                    ))}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </>
      )}

      {quizzes.length > 0 ? (
        <div className="flex flex-col gap-2 pt-2">
          <h3 className="font-semibold">{t('quizzesTitle')}</h3>
          <ul className="flex flex-col gap-2">
            {quizzes.map((quiz) => (
              <li
                key={quiz.id}
                className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface px-4 py-3 md:px-[18px]"
              >
                <span className="inline-flex size-9 items-center justify-center rounded-control bg-primary-soft">
                  <ClipboardCheck aria-hidden="true" className="size-[18px] text-primary" />
                </span>
                <span className="flex-1 font-medium">{quiz.title}</span>
                <span className="text-sm text-text-muted">
                  {t('quizQuestions', { count: quiz.questionCount })}
                </span>
                {quiz.isRequired ? <Badge tone="accent">{t('quizRequired')}</Badge> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
