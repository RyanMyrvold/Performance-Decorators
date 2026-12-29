import type { AnyValue, FallbackWrapper } from '../types.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { isPromise } from '../utilities/isPromise.js';

/**
 * Returns another value when a method throws or rejects.
 *
 * @param createFallback Receives the error and returns the value to use. It may also throw a different error.
 */
export function Fallback<Value extends AnyValue>(
  createFallback: (error: unknown) => Value,
): FallbackWrapper<Value> {
  return createWrapper(() => (invoke) => {
    try {
      const result = invoke();
      return isPromise(result) ? result.catch(createFallback) : result;
    } catch (error) {
      return createFallback(error);
    }
  }) as FallbackWrapper<Value>;
}
