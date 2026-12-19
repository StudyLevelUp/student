'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { fileUpload } from '../core/multipart';
import type { StudentProfileDto, UpdateStudentProfileDto } from './profile.dto';

/** The signed-in student's profile (S-PRF-01..03). */
export function createProfileApi(api: ApiClient) {
  return {
    async get(): Promise<StudentProfileDto> {
      return unwrap(await api.GET('/api/v1/student/profile'));
    },

    async update(body: UpdateStudentProfileDto): Promise<StudentProfileDto> {
      return unwrap(await api.PATCH('/api/v1/student/profile', { body }));
    },

    async uploadPhoto(file: File): Promise<StudentProfileDto> {
      return unwrap(await api.PUT('/api/v1/student/profile/photo', fileUpload(file)));
    },

    async removePhoto(): Promise<StudentProfileDto> {
      return unwrap(await api.DELETE('/api/v1/student/profile/photo'));
    },
  };
}

export type ProfileApi = ReturnType<typeof createProfileApi>;

export function useProfileApi(): ProfileApi {
  const api = useApi();
  return useMemo(() => createProfileApi(api), [api]);
}
