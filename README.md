# Performance Decorators

TypeScript decorators for monitoring and optimizing method performance in Node.js and the browser.

[![CI](https://github.com/RyanMyrvold/Performance-Decorators/actions/workflows/ci.yml/badge.svg)](https://github.com/RyanMyrvold/Performance-Decorators/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/performance-decorators)](https://www.npmjs.com/package/performance-decorators)
[![npm downloads](https://img.shields.io/npm/dm/performance-decorators)](https://www.npmjs.com/package/performance-decorators)

## Installation

```bash
npm install performance-decorators
```

These are standard decorators, so you need TypeScript 5.2 or later **without** `experimentalDecorators`.
The package is an ES module with no dependencies. In Node.js it needs version 22.12 or later.

## Debugging decorators

```ts
import { LogExecutionTime } from 'performance-decorators/debugging';
```

| Decorator                                                        | Reports                                                           |
| ---------------------------------------------------------------- | ----------------------------------------------------------------- |
| `@LogExecutionTime(handler?)`                                    | How long each call takes                                          |
| `@LogMemoryUsage(handler?)`                                      | How much the heap grew or shrank during each call                 |
| `@LogMethodError(rethrow?, handler?)`                            | Anything the method throws or rejects with                        |
| `@LogNetworkRequests(handler?)`                                  | Every `fetch` request made while the method runs                  |
| `@LogReturnValue(handler?)`                                      | What the method returns or resolves to                            |
| `@WarnPerformanceThreshold(thresholdMs?, handler?)`              | Calls slower than the threshold (100 ms)                          |
| `@WarnMemoryLeak(checkIntervalMs?, thresholdPercent?, handler?)` | Heap growth beyond a percentage (20%) since a class instantiation |

They all follow the same rules:

- Output goes to the console unless you pass a `handler`, which replaces it.
- Async methods are measured until their promise settles.
- Apart from `@LogMethodError`, which can suppress errors, they never change what a method returns or throws, even
  if your handler fails.

```ts
class ReportService {
  @LogExecutionTime()
  @WarnPerformanceThreshold(200, (elapsedMs, methodName) => metrics.record(methodName, elapsedMs))
  async generate(id: string) {
    return render(await this.load(id));
  }

  @LogNetworkRequests(({ method, url, status, start, end }) =>
    console.debug(`${method} ${url} returned ${status} in ${end - start} ms`),
  )
  async load(id: string) {
    const response = await fetch(`/api/reports/${id}`);
    return response.json();
  }

  // Log the failure and return undefined instead of throwing.
  @LogMethodError(false)
  parse(json: string) {
    return JSON.parse(json);
  }
}

// Check every 10 seconds, and warn once the heap has grown by more than 25%.
@WarnMemoryLeak(10_000, 25)
class Cache {}
```

Heap usage is only available in Node.js and Chromium-based browsers. Elsewhere, `@LogMemoryUsage` and
`@WarnMemoryLeak` do nothing.

## Optimization decorators

```ts
import { Memoize } from 'performance-decorators/optimization';
```

| Decorator                        | Effect                                                                             |
| -------------------------------- | ---------------------------------------------------------------------------------- |
| `@AutoRetry(retries?, delayMs?)` | Calls a failing method again, 3 times by default, waiting 500 ms before each retry |
| `@Debounce(delayMs?)`            | Runs once calls have paused for 300 ms, with the latest arguments                  |
| `@LazyLoad()`                    | Computes a getter or zero-argument method once                                     |
| `@Memoize(createKey?)`           | Caches results by arguments                                                        |
| `@Throttle(windowMs?)`           | Runs at most once every 300 ms, including the last call made in between            |

State is kept separately for each instance and released with it.

```ts
class SearchService {
  // Every call made before the pause gets the same promise.
  @Debounce(250)
  async search(term: string) {
    return this.query(term);
  }

  @AutoRetry(5, 1000)
  async query(term: string): Promise<string[]> {
    const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }

  @Throttle(100)
  onScroll(position: number) {
    this.loadMore(position);
  }

  @LazyLoad()
  get collator() {
    return new Intl.Collator();
  }

  @Memoize((user: User) => user.id)
  permissions(user: User) {
    return computePermissions(user);
  }
}
```

- `@Memoize` compares plain data by value and everything else by reference. On hot paths with object arguments, a
  `createKey` function is faster.
- `@Memoize` and `@LazyLoad` do not cache failures, including rejected promises.
- `@Debounce` and `@AutoRetry` always return a promise, so they do not compile on methods that return a plain value.

## Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
