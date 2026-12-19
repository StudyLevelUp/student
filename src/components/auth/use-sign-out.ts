'use client';

import { useAuth } from '@/api/auth';
import { useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { toast } from '@/ui/components/toaster';
import { markSignedOutOnPurpose } from '@/shared/lib/signed-out-on-purpose';

/** Log out of this device, then go home (§8.1). */
export function useSignOut(): () => Promise<void> {
  const { signOut } = useAuth();
  const router = useRouter();
  const t = useTranslations('auth');
  return useCallback(async () => {
    markSignedOutOnPurpose();
    await signOut();
    toast.success(t('loggedOut'));
    router.replace('/');
  }, [router, signOut, t]);
}
