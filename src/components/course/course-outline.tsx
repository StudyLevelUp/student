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

  return (
    <section aria-labelledby="course-content" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="course-content" className="text-xl font-semibold">
          {t('contentTitle')}
        </h2>
        {outline.length > 0 ? (
          <p className="text-sm text-text-muted">
            {t('contentSummary', { units: outline.length, lessons: lessonCount })}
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
            <p className="flex items-center gap-2 text-sm text-text-muted">
              <Lock aria-hidden="true" className="size-4" />
              {canRejoin ? t('lockedHintRejoin') : isPaid ? t('lockedHintPaid') : t('lockedHint')}
            </p>
          ) : null}
          <Accordion
            type="multiple"
            defaultValue={outline[0] ? [outline[0].id] : []}
            className="rounded-card border border-border bg-surface px-4"
          >
            {outline.map((unit) => (
              <AccordionItem key={unit.id} value={unit.id}>
                <AccordionTrigger>
                  <span className="flex flex-col gap-0.5">
                    {unit.syllabusUnit ? (
                      <span className="text-sm font-normal text-text-muted">
                        {unit.syllabusUnit.code} · {syllabusTitle(unit.syllabusUnit, locale)}
                      </span>
                    ) : null}
                    {unit.title}
                  </span>
                </AccordionTrigger>
                <AccordionContent className="flex flex-col gap-3">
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
            ))}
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
                className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface px-4 py-3"
              >
                <ClipboardCheck aria-hidden="true" className="size-5 text-primary" />
                <span className="flex-1">{quiz.title}</span>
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
