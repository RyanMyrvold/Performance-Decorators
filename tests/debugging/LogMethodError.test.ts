import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LogMethodError } from '../../src/debugging/LogMethodError.js';
import { argumentsOf } from '../support/argumentsOf.js';

describe('LogMethodError', () => {
  const failure = new Error('failed');

  it('logs to the console and rethrows by default', (t) => {
    const consoleError = t.mock.method(console, 'error', () => {});
    class Service {
      @LogMethodError()
      work() {
        throw failure;
      }
    }

    assert.throws(() => new Service().work(), failure);
    assert.deepEqual(argumentsOf(consoleError), [['work:', failure]]);
  });

  it('reports rejections to the handler', async (t) => {
    const handler = t.mock.fn();
    class Service {
      @LogMethodError(true, handler)
      async work() {
        throw failure;
      }
    }

    await assert.rejects(new Service().work(), failure);
    assert.deepEqual(argumentsOf(handler), [[failure, 'work']]);
  });

  it('returns undefined instead of failing when rethrow is false', async (t) => {
    const handler = t.mock.fn();
    class Service {
      @LogMethodError(false, handler)
      throws() {
        throw failure;
      }

      @LogMethodError(false, handler)
      async rejects() {
        throw failure;
      }
    }

    assert.equal(new Service().throws(), undefined);
    assert.equal(await new Service().rejects(), undefined);
    assert.equal(handler.mock.callCount(), 2);
  });

  it('wraps values that are not errors and keeps the original as the cause', (t) => {
    const handler = t.mock.fn();
    class Service {
      @LogMethodError(true, handler)
      work() {
        throw 'plain text';
      }
    }

    assert.throws(() => new Service().work(), {
      message: 'Non-Error exception: plain text',
      cause: 'plain text',
    });
  });

  it('stays silent when the method succeeds', async (t) => {
    const handler = t.mock.fn();
    class Service {
      @LogMethodError(true, handler)
      returns() {
        return 1;
      }

      @LogMethodError(true, handler)
      async resolves() {
        return 2;
      }
    }

    assert.equal(new Service().returns(), 1);
    assert.equal(await new Service().resolves(), 2);
    assert.equal(handler.mock.callCount(), 0);
  });
});
