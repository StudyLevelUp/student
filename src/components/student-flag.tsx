'use client';

import { useAuth } from '@/api/auth';
import { useServerInsertedHTML } from 'next/navigation';
import { useLayoutEffect, useRef } from 'react';
import { SESSION_HINT_COOKIE } from '@/lib/session-hint';

/**
 * Puts `data-student` on <html> while a student is signed in; the `side:`
 * variant reads it to swap the top bar for the side menu. Pages are static, so
 * a tiny script sets it from the hint cookie before the first paint and the
 * layout does not jump once the session is restored.
 */
export function StudentFlag() {
  const { status } = useAuth();
  const inserted = useRef(false);

  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    const code = `if(/(?:^|; )${SESSION_HINT_COOKIE}=1/.test(document.cookie))document.documentElement.dataset.student=''`;
    return <script dangerouslySetInnerHTML={{ __html: code }} />;
  });

  useLayoutEffect(() => {
    const signedIn =
      status === 'restoring'
        ? document.cookie.split('; ').includes(`${SESSION_HINT_COOKIE}=1`)
        : status === 'authenticated';
    document.documentElement.toggleAttribute('data-student', signedIn);
  }, [status]);

  return null;
}
