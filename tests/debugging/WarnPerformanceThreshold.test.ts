import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { WarnPerformanceThreshold } from '../../src/debugging/WarnPerformanceThreshold.js';
import { argumentsOf } from '../support/argumentsOf.js';
import { useFakeClock } from '../support/useFakeClock.js';

describe('WarnPerformanceThreshold', () => {
  it('only reports calls slower than the threshold', (t) => {
    const advance = useFakeClock(t);
    const handler = t.mock.fn();
    class Service {
      @WarnPerformanceThreshold(50, handler)
      work(elapsedMs: number) {
        advance(elapsedMs);
        return elapsedMs;
      }
    }

    const service = new Service();
    assert.equal(service.work(50), 50);
    assert.equal(handler.mock.callCount(), 0);
    assert.equal(service.work(51), 51);
    assert.deepEqual(argumentsOf(handler), [[51, 'work']]);
  });

  it('reports slow calls that throw or reject', async (t) => {
    const advance = useFakeClock(t);
    const handler = t.mock.fn();
    class Service {
      @WarnPerformanceThreshold(50, handler)
      throws() {
        advance(60);
        throw new Error('thrown');
      }

      @WarnPerformanceThreshold(50, handler)
      async rejects() {
        advance(70);
        throw new Error('rejected');
      }
    }

    assert.throws(() => new Service().throws(), { message: 'thrown' });
    await assert.rejects(new Service().rejects(), { message: 'rejected' });
    assert.deepEqual(argumentsOf(handler), [
      [60, 'throws'],
      [70, 'rejects'],
    ]);
  });

  it('warns on the console by default', (t) => {
    const advance = useFakeClock(t);
    const consoleWarn = t.mock.method(console, 'warn', () => {});
    class Service {
      @WarnPerformanceThreshold()
      work() {
        advance(150);
      }
    }

    new Service().work();
    assert.deepEqual(argumentsOf(consoleWarn), [['work exceeded 100 ms (150.00 ms).']]);
  });

  it('rejects an invalid threshold', () => {
    assert.throws(() => WarnPerformanceThreshold(-1), RangeError);
  });
});
