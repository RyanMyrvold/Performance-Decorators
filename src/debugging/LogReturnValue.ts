import type { MethodDecorator } from '../types.js';
import { notify } from '../utilities/notify.js';
import { observe } from '../utilities/observe.js';

const logValue = (value: unknown, methodName: string): void => console.log(`${methodName}:`, value);

/**
 * Reports what a method returns, or what its promise resolves to. Failed calls are not reported.
 *
 * @param handler Receives the value and the method name. Logs to the console by default.
 */
export function LogReturnValue(
  handler: (value: unknown, methodName: string) => void = logValue,
): MethodDecorator {
  return (method, context) => {
    const methodName = String(context.name);

    return function (...args) {
      return observe(
        () => method.apply(this, args),
        (outcome) => {
          if (outcome.status === 'fulfilled') notify(handler, outcome.value, methodName);
        },
      );
    };
  };
}
