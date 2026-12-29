import { isThenable } from './isThenable.js';

/**
 * Reports how a sync or async call ended, then passes its outcome through unchanged.
 * `onSettled` must not throw.
 */
export function observe<Return>(
  invoke: () => Return,
  onSettled: (outcome: PromiseSettledResult<unknown>) => void,
): Return {
  const fulfil = <Value>(value: Value): Value => {
    onSettled({ status: 'fulfilled', value });
    return value;
  };
  const reject = (reason: unknown): never => {
    onSettled({ status: 'rejected', reason });
    throw reason;
  };

  let result: Return;
  try {
    result = invoke();
  } catch (error) {
    return reject(error);
  }
  return isThenable(result) ? (result.then(fulfil, reject) as Return) : fulfil(result);
}
