import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { setImmediate as nextMacrotask } from 'node:timers/promises';
import { AutoRetry } from '../../src/optimization/AutoRetry.js';
import { useFakeClock } from '../support/useFakeClock.js';

describe('AutoRetry', () => {
  it('retries until the method succeeds', async () => {
    class Service {
      attempts = 0;

      @AutoRetry(2, 0)
      async load(id: number) {
        this.attempts++;
        if (this.attempts < 3) throw new Error('temporary');
        return `item ${id}`;
      }
    }

    const service = new Service();
    assert.equal(await service.load(7), 'item 7');
    assert.equal(service.attempts, 3);
  });

  it('fails with the last error as the cause once retries run out', async () => {
    const failure = new TypeError('offline');
    class Service {
      attempts = 0;

      @AutoRetry(2, 0)
      async load() {
        this.attempts++;
        throw failure;
      }
    }

    const service = new Service();
    await assert.rejects(service.load(), { message: 'load failed after 2 retries: offline', cause: failure });
    assert.equal(service.attempts, 3);
  });

  it('waits before each retry', async (t) => {
    const advance = useFakeClock(t);
    class Service {
      attempts = 0;

      @AutoRetry(1, 1000)
      async load() {
        this.attempts++;
        if (this.attempts === 1) throw new Error('temporary');
        return 'loaded';
      }
    }

    const service = new Service();
    const result = service.load();
    await nextMacrotask();
    advance(999);
    await nextMacrotask();
    assert.equal(service.attempts, 1);

    advance(1);
    assert.equal(await result, 'loaded');
  });

  it('rejects invalid options', () => {
    assert.throws(() => AutoRetry(-1), RangeError);
    assert.throws(() => AutoRetry(Number.NaN), RangeError);
    assert.throws(() => AutoRetry(1, -1), RangeError);
  });
});
