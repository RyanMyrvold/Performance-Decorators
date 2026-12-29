import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Timeout } from '../../src/resilience/Timeout.js';
import { useFakeClock } from '../support/useFakeClock.js';

describe('Timeout', () => {
  it('rejects a call that takes too long', async (t) => {
    const advance = useFakeClock(t);
    class Service {
      @Timeout(100)
      async load() {
        await new Promise(() => {});
      }
    }

    const result = new Service().load();
    advance(100);
    await assert.rejects(result, { name: 'TimeoutError', message: 'load took longer than 100 ms.' });
  });

  it('passes on the outcome of a call that finishes in time', async () => {
    class Service {
      @Timeout(1000)
      async load(id: number) {
        if (id < 0) throw new Error('not found');
        return id;
      }
    }

    assert.equal(await new Service().load(1), 1);
    await assert.rejects(new Service().load(-1), { message: 'not found' });
  });

  it('does not leave its timer running', async (t) => {
    const clearTimer = t.mock.method(globalThis, 'clearTimeout');
    class Service {
      @Timeout(60_000)
      async load() {}
    }

    await new Service().load();
    assert.equal(clearTimer.mock.callCount(), 1);
  });

  it('rejects an invalid timeout', () => {
    assert.throws(() => Timeout(-1), RangeError);
  });
});
