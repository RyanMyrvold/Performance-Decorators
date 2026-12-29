import type { AnyArgs, AsyncMethodWrapper, LeadingArgs } from '../types.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { invokeAsync } from '../utilities/invokeAsync.js';
import { perObject } from '../utilities/perObject.js';
import { serialize } from '../utilities/serialize.js';

/**
 * Shares one run between overlapping calls with the same arguments. Nothing is cached once it settles.
 *
 * @param createKey Derives a key from the arguments; calls with the same key share a run. By default, plain
 * data is compared by value and everything else by reference.
 */
export function Dedupe<Args extends unknown[] = AnyArgs>(
  createKey: (...args: Args) => unknown = (...args) => serialize(args),
): AsyncMethodWrapper<LeadingArgs<Args>> {
  return createWrapper<Args>(() => {
    const runsOf = perObject(() => new Map<unknown, Promise<unknown>>());

    return (invoke, instance, args) => {
      const runs = runsOf(instance);
      const key = createKey(...args);

      let run = runs.get(key);
      if (run === undefined) {
        run = invokeAsync(invoke).finally(() => runs.delete(key));
        runs.set(key, run);
      }
      return run;
    };
  });
}
