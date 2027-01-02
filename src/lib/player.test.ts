import type { CourseOutlineDto } from '@/api/enrolments';
import type { LessonProgressDto, PastPaperQuestionDto, VideoQuestionDto } from '@/api/lessons';
import { describe, expect, it } from 'vitest';
import {
  activeChapterIndex,
  chapterEnd,
  clockTime,
  currentQuestion,
  noteBody,
  nextLesson,
  outlineLessons,
  parseNote,
  questionToAsk,
  startPosition,
  withLessonStatus,
} from './player';

function question(id: string, chapterStartSeconds: number | null): PastPaperQuestionDto {
  return {
    id,
    paperYear: 2019,
    questionNumber: Number(id),
    questionText: null,
    imageUrl: null,
    chapterStartSeconds,
    syllabusSubunit: null,
  };
}

describe('currentQuestion', () => {
  const questions = [question('1', 0), question('2', 120), question('3', 300)];

  it('follows the chapter that has started', () => {
    expect(currentQuestion(questions, 0)?.id).toBe('1');
    expect(currentQuestion(questions, 119)?.id).toBe('1');
    expect(currentQuestion(questions, 120)?.id).toBe('2');
    expect(currentQuestion(questions, 5000)?.id).toBe('3');
  });
  it('falls back to the first question before any chapter starts', () => {
    expect(currentQuestion([question('1', 60), question('2', null)], 10)?.id).toBe('1');
  });
  it('returns null without questions', () => {
    expect(currentQuestion([], 10)).toBeNull();
  });
});

function progress(overrides: Partial<LessonProgressDto>): LessonProgressDto {
  return {
    lessonId: '1',
    status: 'IN_PROGRESS',
    resumePositionSeconds: 0,
    furthestPositionSeconds: 0,
    completedAt: null,
    completionMethod: null,
    courseCompleted: false,
    ...overrides,
  };
}
const video = { id: '9', durationSeconds: 600, qualities: [], thumbnailUrl: null };

describe('startPosition', () => {
  it('resumes where the student stopped', () => {
    expect(
      startPosition(
        { progress: progress({ resumePositionSeconds: 245 }), video, videoQuestions: [] },
        null,
      ),
    ).toBe(245);
  });
  it('starts just before a question that was left open', () => {
    const videoQuestions = [
      { id: '1', startSeconds: 245, questionText: 'a = ?', options: [], result: null },
    ];
    expect(
      startPosition(
        { progress: progress({ resumePositionSeconds: 245 }), video, videoQuestions },
        null,
      ),
    ).toBe(244);
  });
  it('prefers ?t= from a link', () => {
    expect(
      startPosition(
        { progress: progress({ resumePositionSeconds: 245 }), video, videoQuestions: [] },
        '90.7',
      ),
    ).toBe(90);
  });
  it.each(['abc', '-5', ''])('ignores a bad ?t=%j', (value) => {
    expect(
      startPosition(
        { progress: progress({ resumePositionSeconds: 30 }), video, videoQuestions: [] },
        value,
      ),
    ).toBe(30);
  });
  it('starts over for completed lessons and at the very end', () => {
    expect(
      startPosition(
        {
          progress: progress({ status: 'COMPLETED', resumePositionSeconds: 300 }),
          video,
          videoQuestions: [],
        },
        null,
      ),
    ).toBe(0);
    expect(
      startPosition(
        { progress: progress({ resumePositionSeconds: 595 }), video, videoQuestions: [] },
        null,
      ),
    ).toBe(0);
  });
});

describe('withLessonStatus', () => {
  const lesson = (id: string, status: LessonProgressDto['status']) => ({
    id,
    title: `Lesson ${id}`,
    durationSeconds: 600,
    hasVideo: true,
    status,
    resumePositionSeconds: 0,
  });
  const outline: CourseOutlineDto = {
    courseId: '1',
    title: 'Mechanics',
    courseStatus: 'PUBLISHED',
    progressPercent: 33,
    lessonsCompleted: 1,
    lessonsTotal: 3,
    completedAt: null,
    currentLessonId: '1',
    quizzes: [],
    units: [
      {
        id: 'u1',
        title: 'Unit',
        syllabusUnit: null,
        subunits: [
          {
            id: 's1',
            title: 'Subunit',
            syllabusSubunit: null,
            lessons: [
              lesson('1', 'COMPLETED'),
              lesson('2', 'IN_PROGRESS'),
              lesson('3', 'NOT_STARTED'),
            ],
          },
        ],
      },
    ],
  };

  it('updates the lesson and recounts the course', () => {
    const next = withLessonStatus(outline, '2', 'COMPLETED', 600);
    expect(outlineLessons(next).map((item) => item.status)).toEqual([
      'COMPLETED',
      'COMPLETED',
      'NOT_STARTED',
    ]);
    expect(next.lessonsCompleted).toBe(2);
    expect(next.progressPercent).toBe(67);
    expect(next.currentLessonId).toBe('2');
  });
  it('finds the lesson to watch next', () => {
    expect(nextLesson(outline)?.id).toBe('2');
    const second = withLessonStatus(outline, '2', 'COMPLETED', 600);
    expect(nextLesson(second)?.id).toBe('3');
    expect(nextLesson(withLessonStatus(second, '3', 'COMPLETED', 600))).toBeNull();
  });

  it('leaves the original outline untouched', () => {
    withLessonStatus(outline, '1', 'IN_PROGRESS', 10);
    expect(outlineLessons(outline)[0]?.status).toBe('COMPLETED');
  });
});

describe('notes with a video time', () => {
  it('puts the time first and reads it back', () => {
    const body = noteBody(760, '  v = u + at ');
    expect(body).toBe('[12:40] v = u + at');
    expect(parseNote(body)).toEqual({ seconds: 760, text: 'v = u + at' });
  });

  it('reads hours and keeps notes without a time as they are', () => {
    expect(parseNote('[1:02:05] long lesson')).toEqual({ seconds: 3725, text: 'long lesson' });
    expect(parseNote('just text [1:00]')).toEqual({ seconds: null, text: 'just text [1:00]' });
    expect(noteBody(null, ' text ')).toBe('text');
  });
});

describe('chapters', () => {
  const chapters = [{ startSeconds: 0 }, { startSeconds: 240 }, { startSeconds: 780 }];

  it('finds the chapter playing now and where it ends', () => {
    expect(activeChapterIndex(chapters, 500)).toBe(1);
    expect(activeChapterIndex([{ startSeconds: 30 }], 10)).toBe(-1);
    expect(chapterEnd(chapters, 1, 1500)).toBe(780);
    expect(chapterEnd(chapters, 2, 1500)).toBe(1500);
    expect(clockTime(3725)).toBe('1:02:05');
  });
});

describe('questionToAsk', () => {
  const ask = (id: string, startSeconds: number, answered = false): VideoQuestionDto => ({
    id,
    startSeconds,
    questionText: 'a = ?',
    options: [],
    result: answered
      ? {
          questionId: id,
          selectedOptionId: '1',
          correctOptionId: '1',
          isCorrect: true,
          explanation: null,
        }
      : null,
  });
  const none = new Set<string>();

  it('stops when playing reaches the time', () => {
    expect(questionToAsk([ask('1', 40)], 39.8, 40.05, none)?.id).toBe('1');
    expect(questionToAsk([ask('1', 40)], 39.5, 39.8, none)).toBeNull();
    expect(questionToAsk([ask('1', 40)], 40, 40.2, none)).toBeNull();
  });
  it('does not stop for a jump, an answered question or a skipped one', () => {
    expect(questionToAsk([ask('1', 40)], 20, 60, none)).toBeNull();
    expect(questionToAsk([ask('1', 40, true)], 39.8, 40.05, none)).toBeNull();
    expect(questionToAsk([ask('1', 40)], 39.8, 40.05, new Set(['1']))).toBeNull();
  });
});
