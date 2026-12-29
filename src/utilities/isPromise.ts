/**
 * Unlike `instanceof`, this recognizes promises from other realms, such as the ones Jest creates.
 * Unlike looking for `then`, it leaves lazy query builders alone, which would run if they were awaited.
 */
export function isPromise(value: unknown): value is Promise<unknown> {
  return Object.prototype.toString.call(value) === '[object Promise]';
}
