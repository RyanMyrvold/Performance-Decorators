import type { MethodWrapper } from '../types.js';
import { assertAtLeast } from '../utilities/assertAtLeast.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { notify } from '../utilities/notify.js';
import { observe } from '../utilities/observe.js';

/**
 * Warns about calls that take longer than a threshold, including calls that throw or reject.
 *
 * @param thresholdMs The longest acceptable duration. Defaults to 100.
 * @param handler Receives the elapsed milliseconds and the method name. Defaults to a console warning.
 */
export function WarnPerformanceThreshold(
  thresholdMs = 100,
  handler: (elapsedMs: number, methodName: string) => void = (elapsedMs, methodName) =>
    console.warn(`${methodName} exceeded ${thresholdMs} ms (${elapsedMs.toFixed(2)} ms).`),
): MethodWrapper {
  assertAtLeast(0, 'WarnPerformanceThreshold: thresholdMs', thresholdMs);

  return createWrapper((methodName) => (invoke) => {
    const startTime = performance.now();
    return observe(invoke, () => {
      const elapsedMs = performance.now() - startTime;
      if (elapsedMs > thresholdMs) notify(handler, elapsedMs, methodName);
    });
  });
}
