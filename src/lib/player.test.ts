import type { CourseOutlineDto } from '@/api/enrolments';
import type { LessonProgressDto, PastPaperQuestionDto } from '@/api/lessons';
import { describe, expect, it } from 'vitest';
import { currentQuestion, outlineLessons, startPosition, withLessonStatus } from './player';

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
    expect(startPosition({ progress: progress({ resumePositionSeconds: 245 }), video }, null)).toBe(
      245,
    );
  });
  it('prefers ?t= from a link', () => {
    expect(
      startPosition({ progress: progress({ resumePositionSeconds: 245 }), video }, '90.7'),
    ).toBe(90);
  });
  it.each(['abc', '-5', ''])('ignores a bad ?t=%j', (value) => {
    expect(startPosition({ progress: progress({ resumePositionSeconds: 30 }), video }, value)).toBe(
      30,
    );
  });
  it('starts over for completed lessons and at the very end', () => {
    expect(
      startPosition(
        { progress: progress({ status: 'COMPLETED', resumePositionSeconds: 300 }), video },
        null,
      ),
    ).toBe(0);
    expect(startPosition({ progress: progress({ resumePositionSeconds: 595 }), video }, null)).toBe(
      0,
    );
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
  it('leaves the original outline untouched', () => {
    withLessonStatus(outline, '1', 'IN_PROGRESS', 10);
    expect(outlineLessons(outline)[0]?.status).toBe('COMPLETED');
  });
});
