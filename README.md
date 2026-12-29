# Performance Decorators

TypeScript decorators for monitoring, optimizing and hardening methods in Node.js and the browser.

[![CI](https://github.com/RyanMyrvold/Performance-Decorators/actions/workflows/ci.yml/badge.svg)](https://github.com/RyanMyrvold/Performance-Decorators/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/performance-decorators)](https://www.npmjs.com/package/performance-decorators)
[![npm downloads](https://img.shields.io/npm/dm/performance-decorators)](https://www.npmjs.com/package/performance-decorators)

## Installation

```bash
npm install performance-decorators
```

- TypeScript 5.0 or later, with standard decorators or `experimentalDecorators` (as used by NestJS).
- Node.js 22 or later, or a current browser.
- Works in ES module and CommonJS projects, and has no dependencies.

## Usage

```ts
import { AutoRetry, LogExecutionTime, Memoize, Timeout } from 'performance-decorators';

class WeatherService {
  @LogExecutionTime()
  @Memoize({ maxAgeMs: 60_000 })
  @AutoRetry()
  @Timeout(2000)
  async forecast(city: string) {
    const response = await fetch(`https://example.com/forecast/${city}`);
    return response.text();
  }
}
```

Decorators apply from the bottom up. Here each attempt may take two seconds, failed attempts are retried, the result
is cached for a minute, and the time logged covers all of it.

Each group below also has its own entry point, such as `performance-decorators/debugging`.

## Debugging

| Decorator                                           | Effect                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------- |
| `@LogExecutionTime(handler?)`                       | Reports how long each call takes                                    |
| `@LogMethodError(handler?)`                         | Reports whatever the method throws or rejects with                  |
| `@LogNetworkRequests(handler?)`                     | Reports every `fetch` request made while the method runs            |
| `@LogReturnValue(handler?)`                         | Reports what the method returns or resolves to                      |
| `@MeasurePerformance(label?)`                       | Shows each call in the performance panel of browser developer tools |
| `@WarnPerformanceThreshold(thresholdMs?, handler?)` | Reports calls that take longer than a threshold, 100 ms by default  |

- Reports go to the console. Pass a `handler` to send them somewhere else instead.
- Async methods are measured until their promise settles.
- None of these change a method's result or error, even if your handler throws.

```ts
import { LogNetworkRequests, WarnPerformanceThreshold } from 'performance-decorators/debugging';

class ReportService {
  @WarnPerformanceThreshold(200, (elapsedMs, methodName) => metrics.record(methodName, elapsedMs))
  render(report: Report) {
    return template(report);
  }

  @LogNetworkRequests(({ method, url, status, start, end }) =>
    console.debug(`${method} ${url} returned ${status} in ${end - start} ms`),
  )
  async load(id: string) {
    return fetch(`/api/reports/${id}`);
  }
}
```

`@LogNetworkRequests` patches `fetch` globally while the method runs, so it also reports requests that other code makes
in that time.

## Optimization

| Decorator                                           | Effect                                                                     |
| --------------------------------------------------- | -------------------------------------------------------------------------- |
| `@Debounce(delayMs?)`                               | Runs once calls have paused, for 300 ms by default                         |
| `@Dedupe(createKey?)`                               | Shares one run between overlapping calls with the same arguments           |
| `@LazyLoad()`                                       | Computes a getter once, on first use                                       |
| `@LimitConcurrency(maxConcurrent)`                  | Limits how many calls run at the same time, and queues the rest            |
| `@Memoize({ createKey?, maxAgeMs?, maxEntries? }?)` | Caches results by arguments                                                |
| `@Throttle(windowMs?)`                              | Runs immediately, then at most once per window, which is 300 ms by default |

- State is kept separately for each instance and released with it.
- `@Debounce` and `@Throttle` use the arguments of the last call. Every call returns a promise for the run it led to.
- `@Memoize` and `@LazyLoad` do not cache failures, including rejected promises.
- `@Memoize` has no size limit by default. Set `maxEntries` when the arguments vary widely.
- `@Memoize` and `@Dedupe` compare plain data by value and everything else by reference. Pass `createKey` to compare
  something else, or to speed up calls with large arguments.

```ts
import { Debounce, Dedupe, LazyLoad, LimitConcurrency, Memoize } from 'performance-decorators/optimization';

class UserService {
  @Debounce(250)
  async search(term: string) {
    return api.search(term);
  }

  @Dedupe()
  @LimitConcurrency(4)
  async load(id: string) {
    return api.load(id);
  }

  @Memoize({ createKey: (user: User) => user.id, maxEntries: 500 })
  permissions(user: User) {
    return computePermissions(user);
  }

  @LazyLoad()
  get collator() {
    return new Intl.Collator();
  }
}
```

## Resilience

| Decorator                        | Effect                                                                            |
| -------------------------------- | --------------------------------------------------------------------------------- |
| `@AutoRetry(retries?, delayMs?)` | Calls a failing method again, by default 3 times with 500 ms before each retry    |
| `@Fallback(createFallback)`      | Returns another value when the method throws or rejects                           |
| `@Timeout(timeoutMs)`            | Rejects with a `TimeoutError` when a call takes too long, without interrupting it |

```ts
import { Fallback } from 'performance-decorators/resilience';

class SettingsService {
  @Fallback(() => defaultSettings)
  async load(): Promise<Settings> {
    return api.settings();
  }
}
```

## Types

Decorated methods keep the exact type you declared, including generics and overloads. Decorators that would break that
type do not compile: `@AutoRetry`, `@Debounce`, `@Dedupe`, `@LimitConcurrency`, `@Throttle` and `@Timeout` need a method
that returns a promise or nothing, and `@Fallback` needs a value that the method could have returned.

## Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
