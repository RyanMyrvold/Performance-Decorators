import type { AsyncMethodWrapper } from '../types.js';
import { assertAtLeast } from '../utilities/assertAtLeast.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { invokeAsync } from '../utilities/invokeAsync.js';

interface PendingCall extends PromiseWithResolvers<unknown> {
  timer?: ReturnType<typeof setTimeout>;
}

/**
 * Runs a method only once its calls have paused, using the arguments of the last call.
 * Every call made in the meantime returns the same promise, which settles with that one result.
 *
 * @param delayMs How long the calls must pause for. Defaults to 300.
 */
export function Debounce(delayMs = 300): AsyncMethodWrapper {
  assertAtLeast(0, 'Debounce: delayMs', delayMs);

  return createWrapper(() => {
    const pendingCalls = new WeakMap<object, PendingCall>();

    return (invoke, instance) => {
      const pending: PendingCall = pendingCalls.get(instance) ?? Promise.withResolvers();
      pendingCalls.set(instance, pending);

      clearTimeout(pending.timer);
      pending.timer = setTimeout(() => {
        pendingCalls.delete(instance);
        pending.resolve(invokeAsync(invoke));
      }, delayMs);

      return pending.promise;
    };
  });
}
