import type { MethodDecorator } from '../types.js';
import { notify } from '../utilities/notify.js';
import { observe } from '../utilities/observe.js';
import { readHeapUsed } from '../utilities/readHeapUsed.js';

const logDelta = (deltaBytes: number, methodName: string): void =>
  console.log(`${methodName}: Δ ${deltaBytes} bytes`);

/**
 * Reports how much the heap grew or shrank during each call.
 * Does nothing where the runtime does not expose heap usage.
 *
 * @param handler Receives the change in bytes and the method name. Logs to the console by default.
 */
export function LogMemoryUsage(
  handler: (deltaBytes: number, methodName: string) => void = logDelta,
): MethodDecorator {
  return (method, context) => {
    const methodName = String(context.name);

    return function (...args) {
      const heapBefore = readHeapUsed();
      if (heapBefore === undefined) return method.apply(this, args);

      return observe(
        () => method.apply(this, args),
        () => notify(handler, (readHeapUsed() ?? heapBefore) - heapBefore, methodName),
      );
    };
  };
}
