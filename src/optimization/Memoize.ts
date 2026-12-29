import type { AnyArgs, LeadingArgs, MethodWrapper } from '../types.js';
import { assertAtLeast } from '../utilities/assertAtLeast.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { observe } from '../utilities/observe.js';
import { perObject } from '../utilities/perObject.js';
import { serialize } from '../utilities/serialize.js';

export interface MemoizeOptions<Args extends unknown[]> {
  /**
   * Derives the cache key from the arguments. Keys are compared like `Map` keys.
   * By default, plain data is compared by value and everything else by reference.
   */
  createKey?: (...args: Args) => unknown;
  /** How long a result can be reused, counted from the start of the call. Defaults to no limit. */
  maxAgeMs?: number;
  /** How many results to keep per instance before dropping the oldest. Defaults to no limit. */
  maxEntries?: number;
}

interface CacheEntry {
  result: unknown;
  expiresAt: number;
}

// Reading the clock is a large part of the cost of a cache hit, so results that never expire skip it.
const isFresh = ({ expiresAt }: CacheEntry): boolean =>
  expiresAt === Number.POSITIVE_INFINITY || performance.now() < expiresAt;

/** Caches a method's results per instance and arguments. Failures are not cached. */
export function Memoize<Args extends unknown[] = AnyArgs>({
  createKey = (...args) => serialize(args),
  maxAgeMs = Number.POSITIVE_INFINITY,
  maxEntries = Number.POSITIVE_INFINITY,
}: MemoizeOptions<Args> = {}): MethodWrapper<LeadingArgs<Args>> {
  assertAtLeast(0, 'Memoize: maxAgeMs', maxAgeMs);
  assertAtLeast(1, 'Memoize: maxEntries', maxEntries);

  return createWrapper<Args>(() => {
    const cacheOf = perObject(() => new Map<unknown, CacheEntry>());

    return (invoke, instance, args) => {
      const cache = cacheOf(instance);
      const key = createKey(...args);
      const cached = cache.get(key);
      if (cached && isFresh(cached)) return cached.result;

      const entry: CacheEntry = { result: undefined, expiresAt: performance.now() + maxAgeMs };
      entry.result = observe(invoke, (outcome) => {
        if (outcome.status === 'rejected' && cache.get(key) === entry) cache.delete(key);
      });

      // Deleting first moves a renewed entry to the end, which keeps the map ordered from oldest to newest.
      cache.delete(key);
      cache.set(key, entry);
      if (cache.size > maxEntries) cache.delete(cache.keys().next().value);
      return entry.result;
    };
  });
}
