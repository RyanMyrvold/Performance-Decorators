// Every declaration here must compile, with or without `experimentalDecorators`.
import { LogExecutionTime } from 'performance-decorators';
import {
  LogMethodError,
  LogNetworkRequests,
  LogReturnValue,
  MeasurePerformance,
  WarnPerformanceThreshold,
} from 'performance-decorators/debugging';
import {
  Debounce,
  Dedupe,
  LazyLoad,
  LimitConcurrency,
  Memoize,
  Throttle,
} from 'performance-decorators/optimization';
import { AutoRetry, Fallback, Timeout } from 'performance-decorators/resilience';

interface User {
  id: string;
}

export const configured = {
  timed: LogExecutionTime(),
  debounced: Debounce(100),
  deduped: Dedupe(),
  memoized: Memoize({ createKey: (id: string) => id }),
  lazy: LazyLoad(),
  fallback: Fallback(() => null),
};

export abstract class Signatures<Item> {
  @LogExecutionTime()
  optional(a: number, b?: string) {
    return `${a}${b}`;
  }

  @LogReturnValue()
  generic<T>(value: T): T {
    return value;
  }

  overloaded(value: string): string;
  overloaded(value: number): number;
  @LogMethodError()
  overloaded(value: string | number) {
    return value;
  }

  @MeasurePerformance()
  isText(value: unknown): value is string {
    return typeof value === 'string';
  }

  @WarnPerformanceThreshold(50)
  rest(...parts: string[]) {
    return parts.join();
  }

  @configured.timed
  chain(): this {
    return this;
  }

  @LogExecutionTime()
  classGeneric(item: Item): Item[] {
    return [item];
  }

  @LogExecutionTime()
  static create() {
    return 1;
  }

  @LogExecutionTime()
  private hidden() {
    return 1;
  }

  @LogExecutionTime()
  protected inherited() {
    return this.hidden();
  }

  @LogExecutionTime()
  *generator() {
    yield 1;
  }

  @LogNetworkRequests()
  @AutoRetry()
  @Timeout(1000)
  async stacked<T>(value: T): Promise<T> {
    return value;
  }
}

export class Results {
  @Debounce()
  async debounced(term: string): Promise<string | undefined> {
    return term;
  }

  @Throttle(100)
  onScroll(position: number) {
    this.isKeyed({ id: `${position}` }, true);
  }

  @Throttle()
  async save(): Promise<void> {}

  @Debounce()
  sometimes(flag: boolean) {
    return flag ? Promise.resolve(1) : undefined;
  }

  @Dedupe((id: string) => id)
  @LimitConcurrency(2)
  async load(id: string, _signal?: AbortSignal): Promise<User> {
    return { id };
  }

  @Memoize({ createKey: (user: User) => user.id, maxAgeMs: 1000, maxEntries: 10 })
  isKeyed(user: User, strict: boolean) {
    return strict && user.id !== '';
  }

  @Memoize()
  generic<T extends object>(value: T): T[] {
    return [value];
  }

  @LazyLoad()
  get lazy(): Map<string, number> {
    return new Map();
  }

  @Fallback(() => [])
  async list(): Promise<string[]> {
    return ['a'];
  }

  @Fallback(async () => ['cached'])
  async cachedList(): Promise<string[]> {
    return ['a'];
  }

  @Fallback(() => 'guest')
  role(): 'guest' | 'user' {
    return 'user';
  }

  @Fallback(() => undefined)
  find(): User | undefined {
    return undefined;
  }

  @Fallback(() => {})
  notify(): void {}

  @Fallback((error) => {
    throw new Error('mapped', { cause: error });
  })
  mapped(): User {
    return { id: '1' };
  }
}
