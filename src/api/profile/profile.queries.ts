'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../core/api-context';
import { useProfileApi } from './profile.api';
import { profileKeys } from './profile.keys';

/**
 * The signed-in student's profile. Profile settings writes its saves (photo
 * included) into this same query, so every reader, such as the account menu,
 * updates at once.
 */
export function useStudentProfile() {
  const profile = useProfileApi();
  const { user } = useAuth();
  return useQuery({
    queryKey: profileKeys.profile(user?.id ?? ''),
    queryFn: () => profile.get(),
    enabled: user !== null,
  });
}
