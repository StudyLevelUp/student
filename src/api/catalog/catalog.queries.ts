'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { createCatalogApi, type CatalogApi } from './catalog.api';
import { catalogKeys } from './catalog.keys';

/** The catalogue calls, bound to the browser's client (signed in or not). */
export function useCatalogApi(): CatalogApi {
  const api = useApi();
  return useMemo(() => createCatalogApi(api), [api]);
}

/** Districts for the optional school fields; they never change. */
export function useDistricts(enabled = true) {
  const catalog = useCatalogApi();
  return useQuery({
    queryKey: catalogKeys.districts,
    queryFn: () => catalog.districts(),
    enabled,
    staleTime: Infinity,
  });
}

/** School suggestions once a district is chosen and two letters are typed. */
export function useSchools(districtId: number | null, q: string) {
  const catalog = useCatalogApi();
  return useQuery({
    queryKey: catalogKeys.schools(districtId ?? 0, q),
    queryFn: () => catalog.schools(districtId ?? 0, q),
    enabled: districtId !== null && q.length >= 2,
    staleTime: 5 * 60_000,
  });
}
