import { describe, it, expect, vi, afterEach } from 'vitest';
import { fastForward, FF_STEP_MS } from '../src/ui/fastForward.js';

afterEach(() => vi.useRealTimers());

describe('fastForward ("Fill all")', () => {
  it('takes one step per tick until done, then stops', () => {
    vi.useFakeTimers();
    let k = 0;
    const changes = [];
    const ff = fastForward({ step: () => k++, done: () => k >= 5, onChange: (r) => changes.push(r) });
    ff.start();
    expect(k).toBe(1); // the first step is immediate
    expect(ff.running()).toBe(true);
    vi.advanceTimersByTime(FF_STEP_MS * 2);
    expect(k).toBe(3); // each step is shown, not jumped over
    vi.advanceTimersByTime(FF_STEP_MS * 10);
    expect(k).toBe(5);
    expect(ff.running()).toBe(false);
    expect(changes).toEqual([true, false]);
  });

  it('stop() halts it mid-way, and start() does nothing when already done', () => {
    vi.useFakeTimers();
    let k = 0;
    const ff = fastForward({ step: () => k++, done: () => k >= 5 });
    ff.start();
    ff.stop();
    vi.advanceTimersByTime(FF_STEP_MS * 10);
    expect(k).toBe(1);
    k = 5;
    ff.start();
    expect(ff.running()).toBe(false);
  });
});
