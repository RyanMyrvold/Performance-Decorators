import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LogExecutionTime } from '../../src/debugging/LogExecutionTime.js';
import { argumentsOf } from '../support/argumentsOf.js';
import { useFakeClock } from '../support/useFakeClock.js';

describe('LogExecutionTime', () => {
  it('reports the duration of a synchronous call', (t) => {
    const advance = useFakeClock(t);
    const handler = t.mock.fn();
    class Service {
      result = 'done';

      @LogExecutionTime(handler)
      work(elapsedMs: number) {
        advance(elapsedMs);
        return this.result;
      }
    }

    assert.equal(new Service().work(25), 'done');
    assert.deepEqual(argumentsOf(handler), [[25, 'work']]);
  });

  it('reports the duration of an asynchronous call once it settles', async (t) => {
    const advance = useFakeClock(t);
    const handler = t.mock.fn();
    class Service {
      @LogExecutionTime(handler)
      async work() {
        await Promise.resolve();
        advance(40);
        return 'done';
      }
    }

    assert.equal(await new Service().work(), 'done');
    assert.deepEqual(argumentsOf(handler), [[40, 'work']]);
  });

  it('reports calls that throw or reject', async (t) => {
    const advance = useFakeClock(t);
    const handler = t.mock.fn();
    class Service {
      @LogExecutionTime(handler)
      throws() {
        advance(5);
        throw new Error('thrown');
      }

      @LogExecutionTime(handler)
      async rejects() {
        advance(10);
        throw new Error('rejected');
      }
    }

    assert.throws(() => new Service().throws(), { message: 'thrown' });
    await assert.rejects(new Service().rejects(), { message: 'rejected' });
    assert.deepEqual(argumentsOf(handler), [
      [5, 'throws'],
      [10, 'rejects'],
    ]);
  });

  it('logs to the console by default', (t) => {
    const advance = useFakeClock(t);
    const consoleLog = t.mock.method(console, 'log', () => {});
    class Service {
      @LogExecutionTime()
      work() {
        advance(1.234);
      }
    }

    new Service().work();
    assert.deepEqual(argumentsOf(consoleLog), [['work: 1.23 ms']]);
  });

  it('calls a failing handler once and still returns the result', (t) => {
    t.mock.method(console, 'error', () => {});
    const handler = t.mock.fn(() => {
      throw new Error('broken handler');
    });
    class Service {
      @LogExecutionTime(handler)
      work() {
        return 'done';
      }
    }

    assert.equal(new Service().work(), 'done');
    assert.equal(handler.mock.callCount(), 1);
  });
});
