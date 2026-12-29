import type { MethodDecorator } from '../types.js';
import { notify } from '../utilities/notify.js';
import { observe } from '../utilities/observe.js';

const logElapsed = (elapsedMs: number, methodName: string): void =>
  console.log(`${methodName}: ${elapsedMs.toFixed(2)} ms`);

/**
 * Reports how long each call takes, including calls that throw or reject.
 *
 * @param handler Receives the elapsed milliseconds and the method name. Logs to the console by default.
 */
export function LogExecutionTime(
  handler: (elapsedMs: number, methodName: string) => void = logElapsed,
): MethodDecorator {
  return (method, context) => {
    const methodName = String(context.name);

    return function (...args) {
      const startTime = performance.now();
      return observe(
        () => method.apply(this, args),
        () => notify(handler, performance.now() - startTime, methodName),
      );
    };
  };
}
