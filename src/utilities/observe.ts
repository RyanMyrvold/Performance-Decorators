import { isPromise } from './isPromise.js';

/**
 * Reports how a sync or async call ended, then passes its outcome through unchanged.
 * `onSettled` must not throw.
 */
export function observe<Result>(
  invoke: () => Result,
  onSettled: (outcome: PromiseSettledResult<unknown>) => void,
): Result {
  const fulfil = <Value>(value: Value): Value => {
    onSettled({ status: 'fulfilled', value });
    return value;
  };
  const reject = (reason: unknown): never => {
    onSettled({ status: 'rejected', reason });
    throw reason;
  };

  let result: Result;
  try {
    result = invoke();
  } catch (error) {
    return reject(error);
  }
  return isPromise(result) ? (result.then(fulfil, reject) as Result) : fulfil(result);
}
