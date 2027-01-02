'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type {
  LessonDetailDto,
  LessonProgressDto,
  PlaybackDto,
  ProgressHeartbeatDto,
  VideoQuestionResultDto,
} from './lessons.dto';

/** The lesson player (S-PLY-*). */
export function createLessonsApi(api: ApiClient) {
  const lesson = (lessonId: string | number) => ({
    params: { path: { lessonId: toId(lessonId) } },
  });
  return {
    async get(lessonId: string | number): Promise<LessonDetailDto> {
      return unwrap(await api.GET('/api/v1/student/lessons/{lessonId}', lesson(lessonId)));
    },

    /** Signed video URLs: never reuse an old answer. */
    async playback(lessonId: string | number): Promise<PlaybackDto> {
      return unwrap(await api.GET('/api/v1/student/lessons/{lessonId}/playback', lesson(lessonId)));
    },

    /** S-PLY-04: mark complete, or back to in progress. */
    async setCompleted(lessonId: string | number, completed: boolean): Promise<LessonProgressDto> {
      return unwrap(
        completed
          ? await api.PUT('/api/v1/student/lessons/{lessonId}/completion', lesson(lessonId))
          : await api.DELETE('/api/v1/student/lessons/{lessonId}/completion', lesson(lessonId)),
      );
    },

    /** Answers a question inside the video; only then the right answer comes back. */
    async answerVideoQuestion(
      lessonId: string | number,
      questionId: string | number,
      optionId: string,
    ): Promise<VideoQuestionResultDto> {
      return unwrap(
        await api.POST('/api/v1/student/lessons/{lessonId}/video-questions/{questionId}/answer', {
          params: { path: { lessonId: toId(lessonId), questionId: toId(questionId) } },
          body: { optionId },
        }),
      );
    },

    /** Watch position and time, sent every few seconds while playing. */
    async heartbeat(
      lessonId: string | number,
      body: ProgressHeartbeatDto,
      { keepalive = false }: { keepalive?: boolean } = {},
    ): Promise<LessonProgressDto> {
      return unwrap(
        await api.PUT('/api/v1/student/lessons/{lessonId}/progress', {
          ...lesson(lessonId),
          body,
          // Lets the last heartbeat finish while the page closes.
          keepalive,
        }),
      );
    },
  };
}

export type LessonsApi = ReturnType<typeof createLessonsApi>;

export function useLessonsApi(): LessonsApi {
  const api = useApi();
  return useMemo(() => createLessonsApi(api), [api]);
}
