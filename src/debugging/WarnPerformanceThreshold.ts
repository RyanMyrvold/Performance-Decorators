import type { MethodDecorator } from '../types.js';
import { assertNonNegative } from '../utilities/assertNonNegative.js';
import { notify } from '../utilities/notify.js';
import { observe } from '../utilities/observe.js';

/**
 * Warns about calls that take longer than a threshold, including calls that throw or reject.
 *
 * @param thresholdMs The longest acceptable duration.
 * @param handler Receives the elapsed milliseconds and the method name. Logs to the console by default.
 */
export function WarnPerformanceThreshold(
  thresholdMs = 100,
  handler: (elapsedMs: number, methodName: string) => void = (elapsedMs, methodName) =>
    console.warn(`${methodName} exceeded ${thresholdMs} ms (${elapsedMs.toFixed(2)} ms).`),
): MethodDecorator {
  assertNonNegative('WarnPerformanceThreshold: thresholdMs', thresholdMs);

  return (method, context) => {
    const methodName = String(context.name);

    return function (...args) {
      const startTime = performance.now();
      return observe(
        () => method.apply(this, args),
        () => {
          const elapsedMs = performance.now() - startTime;
          if (elapsedMs > thresholdMs) notify(handler, elapsedMs, methodName);
        },
      );
    };
  };
}
