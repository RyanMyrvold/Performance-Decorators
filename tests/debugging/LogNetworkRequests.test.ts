import assert from 'node:assert/strict';
import { describe, it, type TestContext } from 'node:test';
import { LogNetworkRequests, type NetworkLogEntry } from '../../src/debugging/LogNetworkRequests.js';
import { argumentsOf } from '../support/argumentsOf.js';
import { useFakeClock } from '../support/useFakeClock.js';

const URL_A = 'https://example.com/a';
const URL_B = 'https://example.com/b';

const useFakeFetch = (t: TestContext, respond = async () => new Response(null, { statusText: 'OK' })) =>
  t.mock.method(globalThis, 'fetch', respond);

const createHandler = (t: TestContext) => t.mock.fn((_entry: NetworkLogEntry) => {});

const requestsSeenBy = (handler: ReturnType<typeof createHandler>) =>
  handler.mock.calls.map(({ arguments: [entry] }) => `${entry.method} ${entry.url}`);

describe('LogNetworkRequests', () => {
  it('logs each request with its timing in milliseconds', async (t) => {
    const advance = useFakeClock(t);
    const fetchMock = useFakeFetch(t, async () => {
      advance(30);
      return new Response(null, { status: 404, statusText: 'Not Found' });
    });
    const handler = createHandler(t);
    class Api {
      @LogNetworkRequests(handler)
      async load() {
        return (await fetch(URL_A, { method: 'post' })).status;
      }
    }

    assert.equal(await new Api().load(), 404);
    assert.deepEqual(argumentsOf(fetchMock), [[URL_A, { method: 'post' }]]);
    assert.deepEqual(argumentsOf(handler), [
      [{ method: 'POST', url: URL_A, start: 0, end: 30, status: 404, statusText: 'Not Found' }],
    ]);
  });

  it('describes string, URL and Request inputs', async (t) => {
    useFakeFetch(t);
    const handler = createHandler(t);
    class Api {
      @LogNetworkRequests(handler)
      async load() {
        await fetch(URL_A);
        await fetch(new URL(URL_A));
        await fetch(new Request(URL_A, { method: 'PUT' }));
        await fetch(new Request(URL_A, { method: 'PUT' }), { method: 'DELETE' });
      }
    }

    await new Api().load();
    assert.deepEqual(requestsSeenBy(handler), [
      `GET ${URL_A}`,
      `GET ${URL_A}`,
      `PUT ${URL_A}`,
      `DELETE ${URL_A}`,
    ]);
  });

  it('logs requests that fail without a response', async (t) => {
    useFakeFetch(t, () => Promise.reject(new TypeError('fetch failed')));
    const handler = createHandler(t);
    class Api {
      @LogNetworkRequests(handler)
      async load() {
        await fetch(URL_A);
      }
    }

    await assert.rejects(new Api().load(), { message: 'fetch failed' });
    const [entry] = handler.mock.calls[0]?.arguments ?? [];
    assert.equal(entry?.status, 0);
    assert.equal(entry?.statusText, 'TypeError: fetch failed');
  });

  it('restores the original fetch whether the method succeeds or fails', async (t) => {
    const fetchMock = useFakeFetch(t);
    class Api {
      @LogNetworkRequests(createHandler(t))
      async load() {
        assert.notEqual(globalThis.fetch, fetchMock);
      }

      @LogNetworkRequests(createHandler(t))
      fail() {
        throw new Error('failed');
      }
    }

    await new Api().load();
    assert.equal(globalThis.fetch, fetchMock);
    assert.throws(() => new Api().fail());
    assert.equal(globalThis.fetch, fetchMock);
  });

  it('serves every handler while calls overlap', async (t) => {
    const fetchMock = useFakeFetch(t);
    const outerHandler = createHandler(t);
    const innerHandler = createHandler(t);
    class Api {
      @LogNetworkRequests(outerHandler)
      async outer() {
        await fetch(URL_A);
        await this.inner();
      }

      @LogNetworkRequests(innerHandler)
      async inner() {
        await fetch(URL_B);
      }
    }

    await new Api().outer();
    assert.deepEqual(requestsSeenBy(outerHandler), [`GET ${URL_A}`, `GET ${URL_B}`]);
    assert.deepEqual(requestsSeenBy(innerHandler), [`GET ${URL_B}`]);
    assert.equal(globalThis.fetch, fetchMock);
  });

  it('logs a request once when calls sharing a handler overlap', async (t) => {
    useFakeFetch(t);
    const handler = createHandler(t);
    class Api {
      @LogNetworkRequests(handler)
      async load(url: string) {
        await fetch(url);
      }
    }

    const api = new Api();
    await Promise.all([api.load(URL_A), api.load(URL_B)]);
    assert.deepEqual(requestsSeenBy(handler), [`GET ${URL_A}`, `GET ${URL_B}`]);
  });

  it('logs a request that outlives the method that started it', async (t) => {
    useFakeFetch(t);
    const handler = createHandler(t);
    let request: Promise<Response> | undefined;
    class Api {
      @LogNetworkRequests(handler)
      start() {
        request = fetch(URL_A);
      }
    }

    new Api().start();
    assert.equal(handler.mock.callCount(), 0);
    await request;
    assert.deepEqual(requestsSeenBy(handler), [`GET ${URL_A}`]);
  });

  it('keeps a patch that other code applied during the call', async (t) => {
    useFakeFetch(t);
    const otherPatch: typeof fetch = async () => new Response();
    class Api {
      @LogNetworkRequests(createHandler(t))
      async load() {
        globalThis.fetch = otherPatch;
      }
    }

    await new Api().load();
    assert.equal(globalThis.fetch, otherPatch);
  });

  it('logs to the console by default', async (t) => {
    const advance = useFakeClock(t);
    useFakeFetch(t, async () => {
      advance(12.5);
      return new Response(null, { statusText: 'OK' });
    });
    const consoleLog = t.mock.method(console, 'log', () => {});
    class Api {
      @LogNetworkRequests()
      async load() {
        await fetch(URL_A);
      }
    }

    await new Api().load();
    assert.deepEqual(argumentsOf(consoleLog), [[`GET ${URL_A}: 200 OK (12.50 ms)`]]);
  });
});
