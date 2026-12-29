import type { AsyncMethodDecorator, Method } from '../types.js';
import { assertNonNegative } from '../utilities/assertNonNegative.js';

interface PendingCall<Return> extends PromiseWithResolvers<Return> {
  timer?: ReturnType<typeof setTimeout>;
}

/**
 * Runs a method only once its calls have paused, using the arguments of the last call.
 * Every call made in the meantime returns the same promise, which settles with that one result.
 *
 * @param delayMs How long the calls must pause for.
 */
export function Debounce(delayMs = 300): AsyncMethodDecorator {
  assertNonNegative('Debounce: delayMs', delayMs);

  return <This extends object, Args extends unknown[], Return>(
    method: Method<This, Args, Return | Promise<Return>>,
  ) => {
    const pendingCalls = new WeakMap<This, PendingCall<Return>>();

    return function (this: This, ...args: Args): Promise<Return> {
      const pending: PendingCall<Return> = pendingCalls.get(this) ?? Promise.withResolvers<Return>();
      pendingCalls.set(this, pending);

      clearTimeout(pending.timer);
      pending.timer = setTimeout(async () => {
        pendingCalls.delete(this);
        try {
          pending.resolve(await method.apply(this, args));
        } catch (error) {
          pending.reject(error);
        }
      }, delayMs);

      return pending.promise;
    };
  };
}
