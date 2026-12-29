import assert from 'node:assert/strict';
import { describe, it, type TestContext } from 'node:test';
import { Debounce } from '../../src/optimization/Debounce.js';
import { useFakeClock } from '../support/useFakeClock.js';

const createSearch = (t: TestContext, delayMs?: number) => {
  const run = t.mock.fn((term: string) => `results for ${term}`);
  class Search {
    @Debounce(delayMs)
    async search(term: string) {
      return run(term);
    }
  }
  return { Search, run };
};

describe('Debounce', () => {
  it('runs once, with the latest arguments, after calls pause', async (t) => {
    const advance = useFakeClock(t);
    const { Search, run } = createSearch(t, 100);
    const search = new Search();

    search.search('a');
    advance(99);
    const result = search.search('ab');
    advance(99);
    assert.equal(run.mock.callCount(), 0);

    advance(1);
    assert.equal(await result, 'results for ab');
    assert.equal(run.mock.callCount(), 1);
  });

  it('settles every coalesced call with the same result', async (t) => {
    const advance = useFakeClock(t);
    const { Search } = createSearch(t);
    const search = new Search();

    const results = Promise.all([search.search('a'), search.search('ab'), search.search('abc')]);
    advance(300);
    assert.deepEqual(await results, ['results for abc', 'results for abc', 'results for abc']);
  });

  it('runs again after the previous call has run', async (t) => {
    const advance = useFakeClock(t);
    const { Search, run } = createSearch(t, 100);
    const search = new Search();

    const first = search.search('a');
    advance(100);
    const second = search.search('b');
    advance(100);
    assert.deepEqual(await Promise.all([first, second]), ['results for a', 'results for b']);
    assert.equal(run.mock.callCount(), 2);
  });

  it('debounces each instance separately', async (t) => {
    const advance = useFakeClock(t);
    const { Search } = createSearch(t, 100);

    const results = Promise.all([new Search().search('a'), new Search().search('b')]);
    advance(100);
    assert.deepEqual(await results, ['results for a', 'results for b']);
  });

  it('rejects when the method throws or rejects', async (t) => {
    const advance = useFakeClock(t);
    class Service {
      @Debounce(100)
      throws(): void {
        throw new Error('thrown');
      }

      @Debounce(100)
      async rejects() {
        throw new Error('rejected');
      }
    }

    const service = new Service();
    const outcomes = Promise.allSettled([service.throws(), service.rejects()]);
    advance(100);
    assert.deepEqual(
      (await outcomes).map((outcome) => outcome.status === 'rejected' && outcome.reason.message),
      ['thrown', 'rejected'],
    );
  });

  it('does not type-check on a method that returns a plain value', () => {
    class Service {
      // @ts-expect-error callers would receive a promise where the signature says number
      @Debounce(100)
      count() {
        return 1;
      }
    }
    assert.ok(Service);
  });

  it('rejects an invalid delay', () => {
    assert.throws(() => Debounce(-1), RangeError);
  });
});
