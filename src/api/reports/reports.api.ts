'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import type { CreateProblemReportDto, ProblemReportDto } from './reports.dto';

/** Report a problem with a lesson (S-RAT-05). */
export function createReportsApi(api: ApiClient) {
  return {
    async create(body: CreateProblemReportDto): Promise<ProblemReportDto> {
      return unwrap(await api.POST('/api/v1/student/reports', { body }));
    },
  };
}

export type ReportsApi = ReturnType<typeof createReportsApi>;

export function useReportsApi(): ReportsApi {
  const api = useApi();
  return useMemo(() => createReportsApi(api), [api]);
}
