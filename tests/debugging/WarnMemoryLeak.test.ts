import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { setImmediate as nextMacrotask } from 'node:timers/promises';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { WarnMemoryLeak } from '../../src/debugging/WarnMemoryLeak.js';
import { argumentsOf } from '../support/argumentsOf.js';
import { useFakeClock } from '../support/useFakeClock.js';
import { useFakeHeap } from '../support/useFakeHeap.js';

const MB = 1024 * 1024;

setFlagsFromString('--expose-gc');
const collectGarbage: () => void = runInNewContext('gc');

describe('WarnMemoryLeak', () => {
  it('warns at every check while growth exceeds the threshold', (t) => {
    const advance = useFakeClock(t);
    const heap = useFakeHeap(t, 100 * MB);
    const handler = t.mock.fn();
    @WarnMemoryLeak(1000, 10, handler)
    class Cache {}

    const cache = new Cache();
    heap.used = 110 * MB;
    advance(1000);
    assert.equal(handler.mock.callCount(), 0);

    heap.used = 120 * MB;
    advance(1000);
    advance(1000);
    assert.deepEqual(argumentsOf(handler), [
      ['Cache: heap up 20.00% (120.0 MB).'],
      ['Cache: heap up 20.00% (120.0 MB).'],
    ]);
    assert.ok(cache);
  });

  it('preserves the class name, arguments, statics and inheritance', () => {
    class Base {}
    @WarnMemoryLeak()
    class Cache extends Base {
      static readonly limit = 10;
      constructor(readonly size: number) {
        super();
      }
    }
    class NamedCache extends Cache {
      readonly label = `${this.constructor.name} ${this.size}`;
    }

    const cache = new NamedCache(3);
    assert.equal(Cache.name, 'Cache');
    assert.equal(Cache.limit, 10);
    assert.equal(cache.label, 'NamedCache 3');
    assert.ok(cache instanceof Cache && cache instanceof Base);
  });

  it('stops monitoring an instance once it is garbage collected', async (t) => {
    const advance = useFakeClock(t);
    const heap = useFakeHeap(t, 100 * MB);
    const handler = t.mock.fn();
    @WarnMemoryLeak(1000, 10, handler)
    class Cache {}

    const createUnreferencedCache = () => new WeakRef(new Cache());
    const cacheRef = createUnreferencedCache();
    await nextMacrotask();
    collectGarbage();
    assert.equal(cacheRef.deref(), undefined);

    heap.used = 200 * MB;
    advance(1000);
    assert.equal(handler.mock.callCount(), 0);
  });

  it('does not keep the process running', () => {
    const countActiveTimers = () =>
      process.getActiveResourcesInfo().filter((resource) => resource === 'Timeout').length;
    @WarnMemoryLeak()
    class Cache {}

    const timersBefore = countActiveTimers();
    const cache = new Cache();
    assert.equal(countActiveTimers(), timersBefore);
    assert.ok(cache);
  });

  it('rejects invalid options', () => {
    assert.throws(() => WarnMemoryLeak(-1), RangeError);
    assert.throws(() => WarnMemoryLeak(1000, Number.NaN), RangeError);
  });
});
