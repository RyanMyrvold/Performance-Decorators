import type { Method, MethodContext } from '../types.js';
import { observe } from '../utilities/observe.js';
import { perObject } from '../utilities/perObject.js';
import { serialize } from '../utilities/serialize.js';

/**
 * Caches a method's results per instance and arguments. Failures are not cached.
 *
 * By default, arguments that are plain data are compared by value and all others by reference.
 *
 * @param createKey Derives the cache key from the arguments. Keys are compared like `Map` keys.
 */
export function Memoize<Args extends unknown[]>(
  createKey: (...args: Args) => unknown = (...args) => serialize(args),
) {
  return <This extends object, Return>(
    method: Method<This, Args, Return>,
    _context: MethodContext<This, Args, Return>,
  ): Method<This, Args, Return> => {
    const cacheOf = perObject(() => new Map<unknown, Return>());

    return function (...args) {
      const cache = cacheOf(this);
      const key = createKey(...args);
      if (cache.has(key)) return cache.get(key) as Return;

      const result = observe(
        () => method.apply(this, args),
        (outcome) => {
          if (outcome.status === 'rejected') cache.delete(key);
        },
      );
      cache.set(key, result);
      return result;
    };
  };
}
