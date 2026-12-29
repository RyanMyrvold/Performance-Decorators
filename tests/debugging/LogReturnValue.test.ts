import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LogReturnValue } from '../../src/debugging/LogReturnValue.js';
import { argumentsOf } from '../support/argumentsOf.js';

describe('LogReturnValue', () => {
  it('reports any returned value unchanged', (t) => {
    const handler = t.mock.fn();
    class Service {
      @LogReturnValue(handler)
      echo(value: unknown) {
        return value;
      }
    }

    const service = new Service();
    for (const value of [15, 'text', false, null, undefined, [1, 2], { nested: { id: 1 } }]) {
      assert.equal(service.echo(value), value);
      assert.deepEqual(handler.mock.calls.at(-1)?.arguments, [value, 'echo']);
    }
  });

  it('reports what a promise resolves to', async (t) => {
    const handler = t.mock.fn();
    class Service {
      @LogReturnValue(handler)
      async load() {
        return 'data';
      }
    }

    assert.equal(await new Service().load(), 'data');
    assert.deepEqual(argumentsOf(handler), [['data', 'load']]);
  });

  it('does not report calls that throw or reject', async (t) => {
    const handler = t.mock.fn();
    class Service {
      @LogReturnValue(handler)
      throws() {
        throw new Error('thrown');
      }

      @LogReturnValue(handler)
      async rejects() {
        throw new Error('rejected');
      }
    }

    assert.throws(() => new Service().throws(), { message: 'thrown' });
    await assert.rejects(new Service().rejects(), { message: 'rejected' });
    assert.equal(handler.mock.callCount(), 0);
  });

  it('logs to the console by default', (t) => {
    const consoleLog = t.mock.method(console, 'log', () => {});
    class Service {
      @LogReturnValue()
      add(a: number, b: number) {
        return a + b;
      }
    }

    new Service().add(2, 3);
    assert.deepEqual(argumentsOf(consoleLog), [['add:', 5]]);
  });
});
