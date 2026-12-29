// Every decorator here must be rejected, with or without `experimentalDecorators`.
import { AutoRetry, Debounce, Fallback, Memoize, Throttle } from 'performance-decorators';

export class Invalid {
  // @ts-expect-error callers would get a promise instead of a number
  @Debounce()
  debounced() {
    return 1;
  }

  // @ts-expect-error callers would get a promise instead of a number
  @Throttle()
  throttled() {
    return 1;
  }

  // @ts-expect-error callers would get a promise instead of a number
  @AutoRetry()
  retried() {
    return 1;
  }

  // @ts-expect-error the key function takes a string
  @Memoize({ createKey: (id: string) => id })
  mismatchedKey(id: number) {
    return id;
  }

  // @ts-expect-error callers would get null instead of a string
  @Fallback(() => null)
  mismatchedFallback(): string {
    return 'a';
  }

  // @ts-expect-error callers would get null instead of a string
  @Fallback(() => null)
  async mismatchedAsyncFallback(): Promise<string> {
    return 'a';
  }
}
