/** Delays before each retry; the last one repeats. */
export const RETRY_DELAYS_MS = [1000, 2000, 5000, 10_000, 20_000];

export interface AnswerQueueState {
  /** Answers not yet confirmed by the server. */
  pending: number;
  /** The last save failed and is being retried ("Not saved – retrying"). */
  retrying: boolean;
}

export interface AnswerQueueOptions {
  save: (questionId: string, optionId: string | null) => Promise<void>;
  onChange?: (state: AnswerQueueState) => void;
  /** Errors that retrying can't fix (attempt submitted or expired). */
  isFatal?: (error: unknown) => boolean;
  onFatal?: (error: unknown) => void;
  delays?: readonly number[];
}

/**
 * Autosave for quiz answers (§8.5). Each question keeps only its latest
 * choice; saves go one at a time, in order, and failed saves are retried
 * with backoff until they succeed. `flush()` resolves once everything is
 * saved, so submitting never loses an answer.
 */
export class AnswerQueue {
  private readonly pending = new Map<string, string | null>();
  private running = false;
  private retrying = false;
  private failures = 0;
  private stopped: Error | null = null;
  private waiters: { resolve: () => void; reject: (error: unknown) => void }[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private wake: (() => void) | null = null;

  constructor(private readonly options: AnswerQueueOptions) {}

  get state(): AnswerQueueState {
    return { pending: this.pending.size, retrying: this.retrying };
  }

  enqueue(questionId: string, optionId: string | null): void {
    if (this.stopped) return;
    // Re-insert so the latest change goes last.
    this.pending.delete(questionId);
    this.pending.set(questionId, optionId);
    this.emit();
    void this.run();
  }

  /** Resolves when every answer is saved; rejects if saving stopped for good. */
  flush(): Promise<void> {
    if (this.stopped) return Promise.reject(this.stopped);
    if (this.pending.size === 0 && !this.running) return Promise.resolve();
    // Skip the wait of a scheduled retry: the student is waiting now.
    this.wake?.();
    return new Promise((resolve, reject) => {
      this.waiters.push({ resolve, reject });
    });
  }

  /** Pauses saving (the component unmounted); unsaved answers stay queued. */
  dispose(): void {
    this.disposed = true;
    // End a pending retry wait so the loop can stop.
    this.wake?.();
  }

  /** Starts (again) after `dispose()`, e.g. when React remounts the component. */
  activate(): void {
    this.disposed = false;
    void this.run();
  }

  private disposed = false;

  private async run(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      for (;;) {
        if (this.stopped || this.disposed) return;
        const next = this.pending.entries().next();
        if (next.done) break;
        const [questionId, optionId] = next.value;
        try {
          await this.options.save(questionId, optionId);
          // A newer choice may have arrived while this one was in flight: keep it.
          if (this.pending.get(questionId) === optionId) this.pending.delete(questionId);
          this.failures = 0;
          this.retrying = false;
          this.emit();
        } catch (error) {
          if (this.options.isFatal?.(error)) {
            this.stop(error);
            return;
          }
          this.retrying = true;
          this.emit();
          const delays = this.options.delays ?? RETRY_DELAYS_MS;
          const delay = delays[Math.min(this.failures, delays.length - 1)] ?? 0;
          this.failures += 1;
          await new Promise<void>((resolve) => {
            this.wake = () => {
              if (this.timer) clearTimeout(this.timer);
              this.timer = null;
              resolve();
            };
            this.timer = setTimeout(this.wake, delay);
          });
          this.wake = null;
        }
      }
    } finally {
      this.running = false;
    }
    if (this.pending.size === 0) {
      const waiters = this.waiters;
      this.waiters = [];
      waiters.forEach((waiter) => {
        waiter.resolve();
      });
    }
  }

  private stop(error: unknown): void {
    this.stopped = error instanceof Error ? error : new Error(String(error));
    this.pending.clear();
    this.retrying = false;
    this.emit();
    this.options.onFatal?.(error);
    const waiters = this.waiters;
    this.waiters = [];
    waiters.forEach((waiter) => {
      waiter.reject(error);
    });
  }

  private emit(): void {
    this.options.onChange?.(this.state);
  }
}
