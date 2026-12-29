import type { AsyncMethodWrapper } from '../types.js';
import { assertAtLeast } from '../utilities/assertAtLeast.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { invokeAsync } from '../utilities/invokeAsync.js';
import { perObject } from '../utilities/perObject.js';

interface NextRun extends PromiseWithResolvers<unknown> {
  invoke: () => unknown;
}

interface ThrottleState {
  lastRunAt: number;
  nextRun?: NextRun | undefined;
}

/**
 * Runs a method at most once per window. The first call runs immediately.
 * Calls made during the window share one run when it ends, using the arguments of the last call.
 *
 * @param windowMs The shortest time between two runs. Defaults to 300.
 */
export function Throttle(windowMs = 300): AsyncMethodWrapper {
  assertAtLeast(0, 'Throttle: windowMs', windowMs);

  return createWrapper(() => {
    const stateOf = perObject((): ThrottleState => ({ lastRunAt: Number.NEGATIVE_INFINITY }));

    const run = (state: ThrottleState, invoke: () => unknown): Promise<unknown> => {
      state.lastRunAt = performance.now();
      return invokeAsync(invoke);
    };

    return (invoke, instance) => {
      const state = stateOf(instance);
      if (state.nextRun) {
        state.nextRun.invoke = invoke;
        return state.nextRun.promise;
      }

      const remainingMs = state.lastRunAt + windowMs - performance.now();
      if (remainingMs <= 0) return run(state, invoke);

      const nextRun: NextRun = { invoke, ...Promise.withResolvers<unknown>() };
      state.nextRun = nextRun;
      setTimeout(() => {
        state.nextRun = undefined;
        nextRun.resolve(run(state, nextRun.invoke));
      }, remainingMs);
      return nextRun.promise;
    };
  });
}
