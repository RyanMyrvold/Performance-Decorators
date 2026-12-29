import type { AsyncMethodDecorator } from '../types.js';
import { assertNonNegative } from '../utilities/assertNonNegative.js';

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Calls a failing method again until it succeeds or runs out of retries.
 * The final error carries the last failure as its `cause`.
 *
 * @param retries How many times to try again after the first failure.
 * @param delayMs How long to wait before each retry.
 */
export function AutoRetry(retries = 3, delayMs = 500): AsyncMethodDecorator {
  assertNonNegative('AutoRetry: retries', retries);
  assertNonNegative('AutoRetry: delayMs', delayMs);

  return (method, context) => {
    const methodName = String(context.name);

    return async function (...args) {
      for (let retriesUsed = 0; ; retriesUsed++) {
        try {
          return await method.apply(this, args);
        } catch (error) {
          if (retriesUsed >= retries) {
            const reason = error instanceof Error ? error.message : String(error);
            throw new Error(`${methodName} failed after ${retriesUsed} retries: ${reason}`, { cause: error });
          }
          await sleep(delayMs);
        }
      }
    };
  };
}
