import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnswerQueue } from './answer-queue';

const fatal = new Error('submitted');

function setup(impl: (questionId: string, optionId: string | null) => Promise<void> | void) {
  const states: { pending: number; retrying: boolean }[] = [];
  const onFatal = vi.fn();
  const queue = new AnswerQueue({
    save: async (questionId, optionId) => {
      await impl(questionId, optionId);
    },
    onChange: (state) => states.push(state),
    isFatal: (error) => error === fatal,
    onFatal,
    delays: [100, 200],
  });
  return { queue, states, onFatal };
}

describe('AnswerQueue', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('saves answers in order and flushes', async () => {
    const saved: string[] = [];
    const { queue } = setup((q, o) => {
      saved.push(`${q}=${String(o)}`);
    });
    queue.enqueue('1', 'a');
    queue.enqueue('2', 'b');
    await queue.flush();
    expect(saved).toEqual(['1=a', '2=b']);
    expect(queue.state).toEqual({ pending: 0, retrying: false });
  });

  it('keeps only the latest choice for a question', async () => {
    const saved: string[] = [];
    let release: () => void = () => undefined;
    const { queue } = setup(
      (q, o) =>
        new Promise<void>((resolve) => {
          saved.push(`${q}=${String(o)}`);
          release = resolve;
        }),
    );
    queue.enqueue('1', 'a'); // in flight
    queue.enqueue('1', 'b');
    queue.enqueue('1', 'c'); // replaces b before it is sent
    const done = queue.flush();
    release();
    await vi.waitFor(() => {
      expect(saved).toEqual(['1=a', '1=c']);
    });
    release();
    await done;
    expect(queue.state.pending).toBe(0);
  });

  it('retries with backoff and reports it', async () => {
    let calls = 0;
    const { queue, states } = setup(() => {
      calls += 1;
      if (calls < 3) throw new Error('offline');
    });
    queue.enqueue('1', 'a');
    await vi.advanceTimersByTimeAsync(0);
    expect(queue.state).toEqual({ pending: 1, retrying: true });
    await vi.advanceTimersByTimeAsync(100);
    expect(calls).toBe(2);
    await vi.advanceTimersByTimeAsync(200);
    expect(calls).toBe(3);
    expect(queue.state).toEqual({ pending: 0, retrying: false });
    expect(states.some((state) => state.retrying)).toBe(true);
  });

  it('flush skips the retry wait', async () => {
    let calls = 0;
    const { queue } = setup(() => {
      calls += 1;
      if (calls === 1) throw new Error('offline');
    });
    queue.enqueue('1', 'a');
    await vi.advanceTimersByTimeAsync(0);
    await queue.flush();
    expect(calls).toBe(2);
  });

  it('pauses on dispose and carries on after activate (React remount)', async () => {
    const saved: string[] = [];
    const { queue } = setup((q, o) => {
      saved.push(`${q}=${String(o)}`);
    });
    queue.dispose();
    queue.enqueue('1', 'a');
    await vi.advanceTimersByTimeAsync(0);
    expect(saved).toEqual([]);
    expect(queue.state.pending).toBe(1);
    queue.activate();
    await queue.flush();
    expect(saved).toEqual(['1=a']);
  });

  it('stops on a fatal error and rejects flush', async () => {
    const { queue, onFatal } = setup(() => {
      throw fatal;
    });
    queue.enqueue('1', 'a');
    const flushed = queue.flush();
    await expect(flushed).rejects.toBe(fatal);
    expect(onFatal).toHaveBeenCalledWith(fatal);
    queue.enqueue('2', 'b');
    expect(queue.state.pending).toBe(0);
  });
});
