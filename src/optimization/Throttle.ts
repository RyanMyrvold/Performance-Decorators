import type { Method, MethodContext } from '../types.js';
import { assertNonNegative } from '../utilities/assertNonNegative.js';
import { perObject } from '../utilities/perObject.js';

interface ThrottleState<Args> {
  lastRunAt: number;
  /** The latest call made during the current window, which runs when the window ends. */
  waiting?: { args: Args } | undefined;
}

/**
 * Runs a method at most once per window.
 * The first call runs immediately; of those made during the window, only the last runs, when it ends.
 *
 * @param windowMs The shortest time between two runs.
 */
export function Throttle(windowMs = 300) {
  assertNonNegative('Throttle: windowMs', windowMs);

  return <This extends object, Args extends unknown[]>(
    method: Method<This, Args, void>,
    _context: MethodContext<This, Args, void>,
  ): Method<This, Args, void> => {
    const stateOf = perObject((): ThrottleState<Args> => ({ lastRunAt: Number.NEGATIVE_INFINITY }));

    return function (...args) {
      const state = stateOf(this);
      if (state.waiting) {
        state.waiting.args = args;
        return;
      }

      const run = (runArgs: Args): void => {
        state.lastRunAt = performance.now();
        method.apply(this, runArgs);
      };

      const remainingMs = state.lastRunAt + windowMs - performance.now();
      if (remainingMs <= 0) {
        run(args);
        return;
      }

      const waiting = { args };
      state.waiting = waiting;
      setTimeout(() => {
        state.waiting = undefined;
        run(waiting.args);
      }, remainingMs);
    };
  };
}
