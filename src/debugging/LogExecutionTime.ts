import type { MethodWrapper } from '../types.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { notify } from '../utilities/notify.js';
import { observe } from '../utilities/observe.js';

const logElapsed = (elapsedMs: number, methodName: string): void =>
  console.log(`${methodName}: ${elapsedMs.toFixed(2)} ms`);

/**
 * Reports how long each call takes, including calls that throw or reject.
 *
 * @param handler Receives the elapsed milliseconds and the method name. Defaults to logging to the console.
 */
export function LogExecutionTime(
  handler: (elapsedMs: number, methodName: string) => void = logElapsed,
): MethodWrapper {
  return createWrapper((methodName) => (invoke) => {
    const startTime = performance.now();
    return observe(invoke, () => notify(handler, performance.now() - startTime, methodName));
  });
}
