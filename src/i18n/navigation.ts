import { createNavigation } from 'next-intl/navigation';
import { STUDENT_HOME } from '@/lib/session-hint';
import { routing } from './routing';

const navigation = createNavigation(routing);

/** Locale-aware Link, redirect and router: use these instead of next/link and next/navigation. */
export const { Link, redirect, permanentRedirect, useRouter, getPathname } = navigation;

/** The address without its language. A student's Home is `/`, also while the server makes it. */
export function usePathname(): string {
  const pathname = navigation.usePathname();
  return pathname === STUDENT_HOME ? '/' : pathname;
}
