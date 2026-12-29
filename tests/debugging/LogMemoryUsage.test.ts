import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LogMemoryUsage } from '../../src/debugging/LogMemoryUsage.js';
import { argumentsOf } from '../support/argumentsOf.js';
import { useFakeHeap } from '../support/useFakeHeap.js';

describe('LogMemoryUsage', () => {
  it('reports heap growth and shrinkage', (t) => {
    const heap = useFakeHeap(t, 1000);
    const handler = t.mock.fn();
    class Service {
      @LogMemoryUsage(handler)
      allocate(bytes: number) {
        heap.used += bytes;
        return heap.used;
      }
    }

    const service = new Service();
    assert.equal(service.allocate(500), 1500);
    assert.equal(service.allocate(-300), 1200);
    assert.deepEqual(argumentsOf(handler), [
      [500, 'allocate'],
      [-300, 'allocate'],
    ]);
  });

  it('measures asynchronous calls until they settle', async (t) => {
    const heap = useFakeHeap(t, 1000);
    const handler = t.mock.fn();
    class Service {
      @LogMemoryUsage(handler)
      async allocate() {
        await Promise.resolve();
        heap.used += 500;
        throw new Error('out of memory');
      }
    }

    await assert.rejects(new Service().allocate(), { message: 'out of memory' });
    assert.deepEqual(argumentsOf(handler), [[500, 'allocate']]);
  });

  it('logs to the console by default, including symbol names', (t) => {
    const heap = useFakeHeap(t, 1000);
    const consoleLog = t.mock.method(console, 'log', () => {});
    const allocate = Symbol('allocate');
    class Service {
      @LogMemoryUsage()
      [allocate]() {
        heap.used += 64;
      }
    }

    new Service()[allocate]();
    assert.deepEqual(argumentsOf(consoleLog), [['Symbol(allocate): Δ 64 bytes']]);
  });

  it('only runs the method when heap usage is unavailable', (t) => {
    t.mock.method(process, 'memoryUsage', () => ({ heapUsed: undefined }));
    const handler = t.mock.fn();
    class Service {
      @LogMemoryUsage(handler)
      work() {
        return 'done';
      }
    }

    assert.equal(new Service().work(), 'done');
    assert.equal(handler.mock.callCount(), 0);
  });
});
