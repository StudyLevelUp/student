import type { SignupStartedDto } from '@/api/auth';
import { useMemo, useSyncExternalStore } from 'react';

/**
 * A sign-up that waits for the code sent by email. Kept for this tab, because
 * phones often reload the page while the student is reading the email.
 */
export interface PendingSignup {
  signupToken: string;
  email: string;
  /** When a new code can be asked for (ms). */
  resendAt: number;
}

const KEY = 'elearner.signup';
const listeners = new Set<() => void>();
/** For browsers that block storage. */
let inMemory: string | null = null;

function read(): string | null {
  try {
    return sessionStorage.getItem(KEY) ?? inMemory;
  } catch {
    return inMemory;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function savePendingSignup(signup: PendingSignup | null): void {
  inMemory = signup ? JSON.stringify(signup) : null;
  try {
    if (inMemory) sessionStorage.setItem(KEY, inMemory);
    else sessionStorage.removeItem(KEY);
  } catch {
    // Kept in memory only.
  }
  for (const listener of listeners) listener();
}

/** Keeps what the API answered when it sent a code. */
export function rememberSignup(started: SignupStartedDto): void {
  savePendingSignup({
    signupToken: started.signupToken,
    email: started.email,
    resendAt: Date.now() + started.resendAfterSeconds * 1000,
  });
}

export function parsePendingSignup(raw: string | null): PendingSignup | null {
  try {
    const value = JSON.parse(raw ?? 'null') as Partial<PendingSignup> | null;
    return typeof value?.signupToken === 'string' &&
      typeof value.email === 'string' &&
      typeof value.resendAt === 'number'
      ? { signupToken: value.signupToken, email: value.email, resendAt: value.resendAt }
      : null;
  } catch {
    return null;
  }
}

export function usePendingSignup(): PendingSignup | null {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => parsePendingSignup(raw), [raw]);
}
