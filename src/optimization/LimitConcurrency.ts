import type { AsyncMethodWrapper } from '../types.js';
import { assertAtLeast } from '../utilities/assertAtLeast.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { perObject } from '../utilities/perObject.js';

/**
 * Limits how many calls run at the same time on each instance. Further calls wait their turn, in order.
 *
 * @param maxConcurrent How many calls may run at once. Use 1 to run them one after another.
 */
export function LimitConcurrency(maxConcurrent: number): AsyncMethodWrapper {
  assertAtLeast(1, 'LimitConcurrency: maxConcurrent', maxConcurrent);

  return createWrapper(() => {
    const stateOf = perObject(() => ({ running: 0, waiting: [] as (() => void)[] }));

    return async (invoke, instance) => {
      const state = stateOf(instance);
      if (state.running < maxConcurrent) state.running++;
      else await new Promise<void>((resolve) => state.waiting.push(resolve));

      try {
        return await invoke();
      } finally {
        // A waiting call takes over this one's place, so the number running stays the same.
        const startNext = state.waiting.shift();
        if (startNext) startNext();
        else state.running--;
      }
    };
  });
}
