import type { AsyncMethodWrapper } from '../types.js';
import { assertAtLeast } from '../utilities/assertAtLeast.js';
import { createWrapper } from '../utilities/createWrapper.js';

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Calls a failing method again until it succeeds or runs out of retries, then fails with the last error.
 *
 * @param retries How many times to try again after the first failure. Defaults to 3.
 * @param delayMs How long to wait before each retry. Defaults to 500.
 */
export function AutoRetry(retries = 3, delayMs = 500): AsyncMethodWrapper {
  assertAtLeast(0, 'AutoRetry: retries', retries);
  assertAtLeast(0, 'AutoRetry: delayMs', delayMs);

  return createWrapper(() => async (invoke) => {
    for (let retriesLeft = retries; retriesLeft >= 1; retriesLeft--) {
      try {
        return await invoke();
      } catch {
        await sleep(delayMs);
      }
    }
    return invoke();
  });
}
