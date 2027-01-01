'use client';

import { FeedbackDialog } from '@/shared/components/feedback-dialog';
import { Button } from '@/ui/components/button';
import { StarPicker } from '@/shared/components/star-picker';
import { cn } from '@/ui/lib/utils';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, useSyncExternalStore } from 'react';

/**
 * When the student last answered the pilot feedback prompt, kept in this
 * browser. "Sent" retires the prompt for good; "later" rests it for a while,
 * so it asks again at most every few weeks and never mid-lesson.
 */
const KEY = 'elearner.feedbackPrompt';
const CHANGE = 'elearner:feedback-prompt';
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
 * Tapping a star opens the feedback form with that rating chosen.
 */
export function FeedbackPrompt({ className }: { className?: string }) {
  const t = useTranslations('feedbackPrompt');
  // The server never shows it: no flash for people who already answered.
  const raw = useSyncExternalStore(subscribe, read, () => 'server');
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);

  if (raw === 'server' || (isResting(raw) && !open)) return null;

  return (
    <section
      aria-labelledby="feedback-prompt-title"
      className={cn(
        'relative flex flex-wrap items-center gap-x-6 gap-y-2 rounded-card border border-border bg-surface py-4 pr-14 pl-5',
        className,
      )}
    >
      <div className="min-w-0 flex-1 basis-64">
        <h2 id="feedback-prompt-title" className="text-ui font-semibold">
          {t('title')}
        </h2>
        <p className="text-sm text-text-muted">{t('text')}</p>
      </div>
      <StarPicker
        name="feedback-prompt-rating"
        label={t('rateLabel')}
        size="md"
        value={rating}
        onChange={(stars) => {
          setRating(stars);
          setOpen(true);
        }}
      />
      <FeedbackDialog
        open={open}
        initialRating={rating}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setRating(0);
        }}
        onSent={markFeedbackSent}
      />
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('later')}
        title={t('later')}
        className="absolute top-2 right-2 sm:top-1/2 sm:-translate-y-1/2"
        onClick={() => {
          write({ state: 'later', at: Date.now() });
        }}
      >
        <X aria-hidden="true" className="size-4" />
      </Button>
    </section>
  );
}
