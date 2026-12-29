import type { TestContext } from 'node:test';

/** Freezes timers and `performance.now()`. The returned function moves both forward. */
export function useFakeClock(t: TestContext): (elapsedMs: number) => void {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });

  return (elapsedMs) => {
    now += elapsedMs;
    t.mock.timers.tick(elapsedMs);
  };
}
