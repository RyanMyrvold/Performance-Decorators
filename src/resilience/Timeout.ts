import type { AsyncMethodWrapper } from '../types.js';
import { assertAtLeast } from '../utilities/assertAtLeast.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { invokeAsync } from '../utilities/invokeAsync.js';

/**
 * Rejects with a `TimeoutError` when a call takes too long. The method itself is not interrupted.
 *
 * @param timeoutMs How long a call may take.
 */
export function Timeout(timeoutMs: number): AsyncMethodWrapper {
  assertAtLeast(0, 'Timeout: timeoutMs', timeoutMs);

  return createWrapper((methodName) => (invoke) => {
    const { promise: timeout, reject } = Promise.withResolvers<never>();
    const timer = setTimeout(() => {
      // The same error that `AbortSignal.timeout` produces.
      reject(new DOMException(`${methodName} took longer than ${timeoutMs} ms.`, 'TimeoutError'));
    }, timeoutMs);

    return Promise.race([invokeAsync(invoke), timeout]).finally(() => clearTimeout(timer));
  });
}
