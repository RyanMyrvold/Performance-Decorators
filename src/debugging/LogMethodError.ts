import type { MethodWrapper } from '../types.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { notify } from '../utilities/notify.js';
import { observe } from '../utilities/observe.js';

const logError = (error: unknown, methodName: string): void => console.error(`${methodName}:`, error);

/**
 * Reports whatever a method throws or rejects with. The caller still receives the error.
 *
 * @param handler Receives the error and the method name. Defaults to logging to the console.
 */
export function LogMethodError(
  handler: (error: unknown, methodName: string) => void = logError,
): MethodWrapper {
  return createWrapper(
    (methodName) => (invoke) =>
      observe(invoke, (outcome) => {
        if (outcome.status === 'rejected') notify(handler, outcome.reason, methodName);
      }),
  );
}
