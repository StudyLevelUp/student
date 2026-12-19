import type { CourseOutlineDto } from '@/api/enrolments';
import type { LessonDetailDto, LessonProgressDto, PastPaperQuestionDto } from '@/api/lessons';

/** Closer than this to the end counts as finished: start again from the beginning. */
const END_MARGIN_SECONDS = 10;

/** The question for the current chapter: the last one whose chapter has started. */
export function currentQuestion(
  questions: readonly PastPaperQuestionDto[],
  seconds: number,
): PastPaperQuestionDto | null {
  let match: PastPaperQuestionDto | null = null;
  for (const question of questions) {
    const start = question.chapterStartSeconds;
    if (start !== null && start <= seconds && (match?.chapterStartSeconds ?? -1) <= start) {
      match = question;
    }
  }
  return match ?? questions[0] ?? null;
}

/** Where the video starts: `?t=` from a link, else the saved position (S-PLY-07). */
export function startPosition(
  lesson: Pick<LessonDetailDto, 'progress' | 'video'>,
  requested: string | null,
): number {
  const fromLink = Number(requested);
  if (requested && Number.isFinite(fromLink) && fromLink >= 0) return Math.floor(fromLink);
  const { status, resumePositionSeconds } = lesson.progress;
  const duration = lesson.video?.durationSeconds ?? null;
  if (status === 'COMPLETED') return 0;
  if (duration && resumePositionSeconds >= duration - END_MARGIN_SECONDS) return 0;
  return resumePositionSeconds;
}

/** Outline with one lesson's status changed, and the course totals recounted. */
export function withLessonStatus(
  outline: CourseOutlineDto,
  lessonId: string,
  status: LessonProgressDto['status'],
  resumePositionSeconds: number,
): CourseOutlineDto {
  let completed = 0;
  const units = outline.units.map((unit) => ({
    ...unit,
    subunits: unit.subunits.map((subunit) => ({
      ...subunit,
      lessons: subunit.lessons.map((lesson) => {
        const next = lesson.id === lessonId ? { ...lesson, status, resumePositionSeconds } : lesson;
        if (next.status === 'COMPLETED') completed += 1;
        return next;
      }),
    })),
  }));
  const total = outline.lessonsTotal;
  return {
    ...outline,
    units,
    currentLessonId: lessonId,
    lessonsCompleted: completed,
    progressPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}

/** Lessons of the outline in course order. */
export function outlineLessons(outline: CourseOutlineDto) {
  return outline.units.flatMap((unit) => unit.subunits.flatMap((subunit) => subunit.lessons));
}
