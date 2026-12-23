'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type { NoteDto } from './notes.dto';

/** My notes on a lesson (S-PLY-14). Only the student who wrote them can see them. */
export function createNotesApi(api: ApiClient) {
  return {
    async list(lessonId: string | number): Promise<NoteDto[]> {
      return unwrap(
        await api.GET('/api/v1/student/lessons/{lessonId}/notes', {
          params: { path: { lessonId: toId(lessonId) } },
        }),
      );
    },

    async create(lessonId: string | number, body: string): Promise<NoteDto> {
      return unwrap(
        await api.POST('/api/v1/student/lessons/{lessonId}/notes', {
          params: { path: { lessonId: toId(lessonId) } },
          body: { body },
        }),
      );
    },

    async update(noteId: string | number, body: string): Promise<NoteDto> {
      return unwrap(
        await api.PATCH('/api/v1/student/notes/{noteId}', {
          params: { path: { noteId: toId(noteId) } },
          body: { body },
        }),
      );
    },

    async remove(noteId: string | number): Promise<void> {
      unwrap(
        await api.DELETE('/api/v1/student/notes/{noteId}', {
          params: { path: { noteId: toId(noteId) } },
        }),
      );
    },
  };
}

export type NotesApi = ReturnType<typeof createNotesApi>;

export function useNotesApi(): NotesApi {
  const api = useApi();
  return useMemo(() => createNotesApi(api), [api]);
}
