import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LogMethodError } from '../../src/debugging/LogMethodError.js';
import { argumentsOf } from '../support/argumentsOf.js';

describe('LogMethodError', () => {
  it('reports what a method throws or rejects with, then lets it through', async (t) => {
    const handler = t.mock.fn();
    const failure = new Error('failed');
    class Service {
      @LogMethodError(handler)
      throws() {
        throw 'plain text';
      }

      @LogMethodError(handler)
      async rejects() {
        throw failure;
      }
    }

    assert.throws(
      () => new Service().throws(),
      (thrown) => thrown === 'plain text',
    );
    await assert.rejects(new Service().rejects(), failure);
    assert.deepEqual(argumentsOf(handler), [
      ['plain text', 'throws'],
      [failure, 'rejects'],
    ]);
  });

  it('stays silent when the method succeeds', async (t) => {
    const handler = t.mock.fn();
    class Service {
      @LogMethodError(handler)
      returns() {
        return 1;
      }

      @LogMethodError(handler)
      async resolves() {
        return 2;
      }
    }

    assert.equal(new Service().returns(), 1);
    assert.equal(await new Service().resolves(), 2);
    assert.equal(handler.mock.callCount(), 0);
  });

  it('logs to the console by default', (t) => {
    const consoleError = t.mock.method(console, 'error', () => {});
    const failure = new Error('failed');
    class Service {
      @LogMethodError()
      work() {
        throw failure;
      }
    }

    assert.throws(() => new Service().work(), failure);
    assert.deepEqual(argumentsOf(consoleError), [['work:', failure]]);
  });
});
