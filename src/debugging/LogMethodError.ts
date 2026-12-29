import type { Method, MethodContext, MethodDecorator } from '../types.js';
import { isThenable } from '../utilities/isThenable.js';
import { notify } from '../utilities/notify.js';

const logError = (error: Error, methodName: string): void => console.error(`${methodName}:`, error);

const toError = (thrown: unknown): Error =>
  thrown instanceof Error ? thrown : new Error(`Non-Error exception: ${String(thrown)}`, { cause: thrown });

/**
 * Reports anything a method throws or rejects with. Values that are not errors are wrapped in one.
 *
 * @param rethrow When false, a failed call returns `undefined` instead of throwing.
 * @param handler Receives the error and the method name. Logs to the console by default.
 */
export function LogMethodError(
  rethrow = true,
  handler: (error: Error, methodName: string) => void = logError,
): MethodDecorator {
  return <This extends object, Args extends unknown[], Return>(
    method: Method<This, Args, Return>,
    context: MethodContext<This, Args, Return>,
  ) => {
    const methodName = String(context.name);

    const handleFailure = (thrown: unknown): Return => {
      const error = toError(thrown);
      notify(handler, error, methodName);
      if (rethrow) throw error;
      return undefined as Return;
    };

    return function (this: This, ...args: Args): Return {
      try {
        const result = method.apply(this, args);
        return isThenable(result) ? (result.then(undefined, handleFailure) as Return) : result;
      } catch (thrown) {
        return handleFailure(thrown);
      }
    };
  };
}
