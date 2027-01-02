import type { CourseOutlineDto } from '@/api/enrolments';
import type {
  LessonDetailDto,
  LessonProgressDto,
  PastPaperQuestionDto,
  VideoQuestionDto,
} from '@/api/lessons';

type OutlineLesson = CourseOutlineDto['units'][number]['subunits'][number]['lessons'][number];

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
  lesson: Pick<LessonDetailDto, 'progress' | 'video' | 'videoQuestions'>,
  requested: string | null,
): number {
  const fromLink = Number(requested);
  if (requested && Number.isFinite(fromLink) && fromLink >= 0) return Math.floor(fromLink);
  const { status, resumePositionSeconds } = lesson.progress;
  const duration = lesson.video?.durationSeconds ?? null;
  if (status === 'COMPLETED') return 0;
  if (duration && resumePositionSeconds >= duration - END_MARGIN_SECONDS) return 0;
  // Left while a question was open: start just before it, so it is asked again.
  const atQuestion = lesson.videoQuestions.some(
    ({ startSeconds, result }) => startSeconds === resumePositionSeconds && !result,
  );
  return atQuestion ? resumePositionSeconds - 1 : resumePositionSeconds;
}

/** A bigger step between two looks at the video's time is a jump, not watching. */
const MAX_WATCHED_STEP_SECONDS = 3;
/** "Watch this part again" goes this far back. */
export const QUESTION_REWIND_SECONDS = 30;

/** The question the video has just reached by playing from `from` to `to`. */
export function questionToAsk(
  questions: readonly VideoQuestionDto[],
  from: number,
  to: number,
  skipped: ReadonlySet<string>,
): VideoQuestionDto | null {
  if (to <= from || to - from > MAX_WATCHED_STEP_SECONDS) return null;
  return (
    questions.find(
      ({ id, startSeconds, result }) =>
        from < startSeconds && startSeconds <= to && !result && !skipped.has(id),
    ) ?? null
  );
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

/** The lesson to watch next: the last one opened, else the first one not done. */
export function nextLesson(outline: CourseOutlineDto): OutlineLesson | null {
  const lessons = outlineLessons(outline);
  const open = lessons.filter((lesson) => lesson.status !== 'COMPLETED');
  if (open.length === 0) return null;
  const current = lessons.find((lesson) => lesson.id === outline.currentLessonId);
  if (current && current.status !== 'COMPLETED') return current;
  const from = current ? lessons.indexOf(current) : -1;
  return lessons.slice(from + 1).find((lesson) => lesson.status !== 'COMPLETED') ?? open[0] ?? null;
}

/** 75 → "1:15", 3725 → "1:02:05". */
export function clockTime(seconds: number): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${String(h)}:${String(m).padStart(2, '0')}:${s}` : `${String(m)}:${s}`;
}

const NOTE_TIME = /^\[(?:(\d{1,2}):)?(\d{1,3}):(\d{2})\][ \t]?/;

/**
 * A note's text as saved: the video time goes first, in brackets ("[12:40] v = u + at"),
 * because the notes API stores only text.
 */
export function noteBody(seconds: number | null, text: string): string {
  const trimmed = text.trim();
  return seconds === null ? trimmed : `[${clockTime(seconds)}] ${trimmed}`;
}

/** Splits a saved note into its video time (if it has one) and its text. */
export function parseNote(body: string): { seconds: number | null; text: string } {
  const match = NOTE_TIME.exec(body);
  if (!match) return { seconds: null, text: body };
  const [whole, h, m, s] = match;
  const seconds = Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s);
  return { seconds, text: body.slice(whole.length) };
}

/** The chapter playing at `seconds`, or null before the first one. */
export function activeChapterIndex(
  chapters: readonly { startSeconds: number }[],
  seconds: number,
): number {
  let index = -1;
  chapters.forEach((chapter, i) => {
    if (chapter.startSeconds <= seconds) index = i;
  });
  return index;
}

/** Where each chapter ends: the next one's start, or the end of the video. */
export function chapterEnd(
  chapters: readonly { startSeconds: number }[],
  index: number,
  duration: number,
): number {
  return (
    chapters[index + 1]?.startSeconds ?? Math.max(duration, chapters[index]?.startSeconds ?? 0)
  );
}
