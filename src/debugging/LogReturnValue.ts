import type { MethodWrapper } from '../types.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { notify } from '../utilities/notify.js';
import { observe } from '../utilities/observe.js';

const logValue = (value: unknown, methodName: string): void => console.log(`${methodName}:`, value);

/**
 * Reports what a method returns, or what its promise resolves to. Failed calls are not reported.
 *
 * @param handler Receives the value and the method name. Defaults to logging to the console.
 */
export function LogReturnValue(
  handler: (value: unknown, methodName: string) => void = logValue,
): MethodWrapper {
  return createWrapper(
    (methodName) => (invoke) =>
      observe(invoke, (outcome) => {
        if (outcome.status === 'fulfilled') notify(handler, outcome.value, methodName);
      }),
  );
}
