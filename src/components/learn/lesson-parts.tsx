'use client';

import type { LessonDetailDto } from '@/api/lessons';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Check, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { rowsBox } from '@/components/common/page';
import { routes } from '@/lib/routes';

/** The quizzes attached to this lesson. */
export function LessonQuizzes({
  courseId,
  quizzes,
}: {
  courseId: string;
  quizzes: LessonDetailDto['quizzes'];
}) {
  const t = useTranslations('player');
  if (quizzes.length === 0) return null;
  return (
    <section aria-labelledby="lesson-quizzes" className="flex flex-col gap-3">
      <h2 id="lesson-quizzes" className="text-[1.0625rem] font-semibold">
        {t('checkYourself')}
      </h2>
      <ul className={rowsBox}>
        {quizzes.map((quiz) => (
          <li key={quiz.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3.5">
            <span className="flex min-w-0 flex-1 basis-48 flex-col">
              <span className="text-ui font-semibold">{quiz.title}</span>
              <span className="text-sm text-text-muted">
                {t('quizQuestions', { count: quiz.questionCount })}
                {quiz.isRequired ? `, ${t('quizRequired')}` : ''}
              </span>
            </span>
            <Button asChild variant="outline">
              <Link href={routes.quiz(courseId, quiz.id)}>{t('startQuiz')}</Link>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Key({ children }: { children: string }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-inner border border-border-strong bg-surface px-1.5 font-mono text-xs text-text">
      {children}
    </kbd>
  );
}

const SHORTCUTS = [
  ['play', ['Space', 'K']],
  ['skip', ['J', 'L']],
  ['seek', ['←', '→']],
  ['volume', ['↑', '↓']],
  ['mute', ['M']],
  ['fullscreen', ['F']],
  ['note', ['N']],
  ['help', ['?']],
] as const;

/** The list of keyboard shortcuts (the player had them; now students can find them). */
export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations('player');
  const tc = useTranslations('common');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={tc('close')} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('shortcuts')}</DialogTitle>
          <DialogDescription>{t('shortcutsHint')}</DialogDescription>
        </DialogHeader>
        <dl className="mt-4 flex flex-col divide-y divide-border">
          {SHORTCUTS.map(([name, keys]) => (
            <div key={name} className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-sm">{t(`shortcut.${name}`)}</dt>
              <dd className="flex gap-1">
                {keys.map((key) => (
                  <Key key={key}>{key}</Key>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}

const COUNTDOWN_SECONDS = 5;

/**
 * Shown over the video when it ends: whether the lesson is saved as complete,
 * the next lesson after a short countdown, or the quiz first.
 */
export function LessonEnd({
  courseId,
  completed,
  lessonsCompleted,
  lessonsTotal,
  nextId,
  nextTitle,
  quiz,
  onStay,
  onReplay,
  onMarkComplete,
}: {
  courseId: string;
  completed: boolean;
  lessonsCompleted: number;
  lessonsTotal: number;
  nextId: string | null | undefined;
  nextTitle: string | null;
  quiz: LessonDetailDto['quizzes'][number] | null;
  onStay: () => void;
  onReplay: () => void;
  onMarkComplete: () => void;
}) {
  const t = useTranslations('player');
  const router = useRouter();
  const [left, setLeft] = useState(COUNTDOWN_SECONDS);
  const nextHref = nextId ? routes.lesson(courseId, nextId) : null;

  useEffect(() => {
    if (!nextHref) return;
    const timer = window.setInterval(() => {
      setLeft((value) => Math.max(0, value - 1));
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [nextHref]);

  useEffect(() => {
    if (nextHref && left === 0) router.push(nextHref);
  }, [left, nextHref, router]);

  const quietLink =
    'inline-flex min-h-11 items-center underline underline-offset-4 hover:no-underline focus-visible:outline-white';

  return (
    <div className="absolute inset-0 z-20 flex overflow-y-auto bg-stage px-4 py-3 text-white md:p-4">
      {/* m-auto, not centring: when it is too tall it scrolls from its top. */}
      <div className="m-auto flex w-full max-w-lg flex-col gap-2 md:gap-5">
        <div>
          <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-[-0.02em] text-white md:text-[1.625rem]">
            {completed ? (
              <Check aria-hidden="true" className="size-6 shrink-0" strokeWidth={3} />
            ) : null}
            {nextHref || !completed
              ? completed
                ? t('end.completeTitle')
                : t('end.endTitle')
              : t('end.courseEndTitle')}
          </h2>
          <p className="text-sm text-white/75 md:text-ui">
            {completed
              ? t('end.savedText', { completed: lessonsCompleted, total: lessonsTotal })
              : t('end.notSavedText')}
          </p>
        </div>
        {!completed ? (
          <Button
            variant="outline"
            className="self-start border-white/50 bg-transparent text-white hover:bg-white/10"
            onClick={onMarkComplete}
          >
            <Check aria-hidden="true" className="size-4" />
            {t('markComplete')}
          </Button>
        ) : null}

        {nextHref && nextTitle ? (
          <div className="flex items-center gap-4 border-y border-white/20 py-3 md:py-4">
            <span className="flex min-w-0 flex-1 flex-col">
              <span aria-live="polite" className="text-sm text-white/75">
                {t('end.upNextIn', { seconds: left })}
              </span>
              <span className="truncate font-semibold">{nextTitle}</span>
            </span>
            <Button asChild variant="highlight">
              <Link href={nextHref}>
                <Play aria-hidden="true" className="size-4" fill="currentColor" />
                {t('end.playNow')}
              </Link>
            </Button>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-4 text-xs font-medium md:gap-x-6 md:text-sm">
          {nextHref ? (
            <button type="button" onClick={onStay} className={quietLink}>
              {t('end.stay')}
            </button>
          ) : (
            <button type="button" onClick={onReplay} className={quietLink}>
              {t('end.watchAgain')}
            </button>
          )}
          {quiz ? (
            <Link href={routes.quiz(courseId, quiz.id)} className={quietLink}>
              {t('end.checkFirst', { count: quiz.questionCount })}
            </Link>
          ) : null}
          {!nextHref ? (
            <Link href={routes.courseProgress(courseId)} className={quietLink}>
              {t('seeProgress')}
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
