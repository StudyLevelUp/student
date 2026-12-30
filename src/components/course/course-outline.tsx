'use client';

import type { CourseDetailDto } from '@/api/catalog';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/ui/components/accordion';
import { Link } from '@/i18n/navigation';
import { Lock } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Duration } from '@/components/common/duration';
import { splitClock, syllabusTitle } from '@/shared/lib/format';
import { routes } from '@/lib/routes';
import { rowsBox } from '@/components/common/page';
import { sectionTitle } from './section-title';
import { useEnrolment } from './enrolment-context';
import { FreePreviewButton } from './preview-player';

type Lesson = CourseDetailDto['outline'][number]['subunits'][number]['lessons'][number];

function LessonRow({
  lesson,
  number,
  canPreview,
  href,
}: {
  lesson: Lesson;
  number: number;
  canPreview: boolean;
  /** Set when the student is enrolled: the title opens the lesson. */
  href: string | null;
}) {
  const t = useTranslations();
  const clock = lesson.durationSeconds ? splitClock(lesson.durationSeconds) : null;

  return (
    <li className="flex min-h-11 items-center gap-3 text-sm">
      <span aria-hidden="true" className="w-5 shrink-0 font-mono text-[0.8125rem] text-text-muted">
        {number}
      </span>
      {/* Title first; the free link wraps under it on narrow screens. */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 py-1.5">
        <span className="min-w-0 flex-[1_1_12rem]">
          {href ? (
            <Link href={href} className="underline underline-offset-4 hover:no-underline">
              {lesson.title}
            </Link>
          ) : (
            lesson.title
          )}
          {lesson.isLocked ? <span className="sr-only"> ({t('course.locked')})</span> : null}
          {!lesson.hasVideo ? (
            <span className="block text-[0.8125rem] text-text-muted">{t('course.noVideo')}</span>
          ) : null}
        </span>
        {canPreview && lesson.isFreePreview && lesson.hasVideo ? (
          <FreePreviewButton lessonId={lesson.id} title={lesson.title} />
        ) : null}
      </div>
      {clock ? (
        <span className="shrink-0 font-mono text-[0.8125rem] text-text-muted">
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

  const numbers = new Map(
    outline
      .flatMap((unit) => unit.subunits.flatMap((subunit) => subunit.lessons))
      .map((lesson, index) => [lesson.id, index + 1]),
  );

  return (
    <>
      <section aria-labelledby="course-content" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="course-content" className={sectionTitle}>
            {t('contentTitle')}
          </h2>
          {outline.length > 0 ? (
            <p className="flex flex-wrap items-center gap-x-4 text-sm text-text-muted">
              {t('contentSummary', { units: outline.length, lessons: lessonCount })}
              {outline.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpenUnits(allOpen ? [] : outline.map((unit) => unit.id));
                  }}
                  className="-my-2 inline-flex min-h-11 items-center font-medium text-text underline underline-offset-4 hover:no-underline"
                >
                  {allOpen ? t('collapseAll') : t('expandAll')}
                </button>
              ) : null}
            </p>
          ) : null}
        </div>

        {outline.length === 0 ? (
          <p className="text-ui text-text-muted">{t('contentEmpty')}</p>
        ) : (
          <>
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
                return (
                  <AccordionItem key={unit.id} value={unit.id}>
                    <AccordionTrigger className="min-h-15 px-5 py-2.5 focus-visible:-outline-offset-2">
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-ui font-semibold">
                          {t('unitTitle', { number: index + 1, title: unit.title })}
                        </span>
                        <span className="text-sm font-normal text-text-muted">
                          {t('unitLessons', { count: lessons.length })}
                          {seconds > 0 ? (
                            <>
                              {', '}
                              <Duration seconds={seconds} />
                            </>
                          ) : null}
                          {unit.syllabusUnit
                            ? `. ${t('syllabusUnit', {
                                code: unit.syllabusUnit.code,
                                title: syllabusTitle(unit.syllabusUnit, locale),
                              })}`
                            : null}
                        </span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="flex flex-col gap-2 px-5">
                      {unit.subunits.map((subunit) => (
                        <div key={subunit.id}>
                          {/* A lone subunit named like its unit adds nothing. */}
                          {unit.subunits.length > 1 || subunit.title !== unit.title ? (
                            <h3 className="text-sm text-text-muted">{subunit.title}</h3>
                          ) : null}
                          <ul>
                            {subunit.lessons.map((lesson) => (
                              <LessonRow
                                key={lesson.id}
                                lesson={lesson}
                                number={numbers.get(lesson.id) ?? 0}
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
            {!isEnrolled ? (
              <p className="flex items-center gap-2 text-sm text-text-muted">
                <Lock aria-hidden="true" className="size-4 shrink-0" />
                {canRejoin ? t('lockedHintRejoin') : isPaid ? t('lockedHintPaid') : t('lockedHint')}
              </p>
            ) : null}
          </>
        )}
      </section>

      {quizzes.length > 0 ? (
        <section aria-labelledby="course-quizzes" className="flex flex-col gap-4">
          <h2 id="course-quizzes" className={sectionTitle}>
            {t('quizzesTitle')}
          </h2>
          <ul className={rowsBox}>
            {quizzes.map((quiz) => (
              <li
                key={quiz.id}
                className="flex flex-wrap items-baseline justify-between gap-x-4 px-5 py-3.5"
              >
                <span className="text-ui font-semibold">{quiz.title}</span>
                <span className="text-sm text-text-muted">
                  {[
                    t('quizQuestions', { count: quiz.questionCount }),
                    quiz.isRequired ? t('quizRequired') : null,
                  ]
                    .filter(Boolean)
                    .join('. ')}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
