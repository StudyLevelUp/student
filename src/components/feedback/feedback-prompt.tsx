'use client';

import { FeedbackDialog } from '@/shared/components/feedback-dialog';
import { Button } from '@/ui/components/button';
import { MessageSquareHeart } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, useSyncExternalStore } from 'react';

/**
 * When the student last answered the pilot feedback prompt, kept in this
 * browser. "Sent" retires the prompt for good; "later" rests it for a while,
 * so it asks again at most every few weeks and never mid-lesson.
 */
const KEY = 'sisu.feedbackPrompt';
const CHANGE = 'sisu:feedback-prompt';
const REST_MS = 21 * 24 * 60 * 60 * 1000;

interface Answer {
  state: 'sent' | 'later';
  at: number;
}

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function write(answer: Answer) {
  try {
    localStorage.setItem(KEY, JSON.stringify(answer));
  } catch {
    // Private mode or storage full: the prompt just shows again next visit.
  }
  window.dispatchEvent(new Event(CHANGE));
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

function isResting(raw: string | null): boolean {
  if (!raw) return false;
  try {
    const answer = JSON.parse(raw) as Partial<Answer>;
    if (answer.state === 'sent') return true;
    return answer.state === 'later' && Date.now() - (answer.at ?? 0) < REST_MS;
  } catch {
    return false;
  }
}

/** Remember that feedback was sent, wherever it was sent from. */
export function markFeedbackSent() {
  write({ state: 'sent', at: Date.now() });
}

/**
 * A quiet invitation to give pilot feedback, for students who have studied
 * at least a little. Shown inline (never as a pop-up), with "Not now".
 */
export function FeedbackPrompt({ className }: { className?: string }) {
  const t = useTranslations('feedbackPrompt');
  // The server never shows it: no flash for people who already answered.
  const raw = useSyncExternalStore(subscribe, read, () => 'server');
  const [open, setOpen] = useState(false);

  if (raw === 'server' || (isResting(raw) && !open)) return null;

  return (
    <section
      aria-labelledby="feedback-prompt-title"
      className={`flex flex-col gap-4 rounded-card border border-primary-soft bg-primary-soft/40 p-4 sm:flex-row sm:items-center sm:p-5 ${className ?? ''}`}
    >
      <span className="hidden size-11 shrink-0 items-center justify-center rounded-full bg-surface text-primary sm:flex">
        <MessageSquareHeart aria-hidden="true" className="size-6" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 id="feedback-prompt-title" className="font-semibold">
          {t('title')}
        </h2>
        <p className="text-sm text-text-muted">{t('text')}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button
          variant="ghost"
          onClick={() => {
            write({ state: 'later', at: Date.now() });
          }}
        >
          {t('later')}
        </Button>
        <FeedbackDialog
          open={open}
          onOpenChange={setOpen}
          onSent={markFeedbackSent}
          trigger={(show) => <Button onClick={show}>{t('send')}</Button>}
        />
      </div>
    </section>
  );
}
