import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { notify } from '../../src/utilities/notify.js';
import { argumentsOf } from '../support/argumentsOf.js';

describe('notify', () => {
  it('passes the arguments to the handler', (t) => {
    const handler = t.mock.fn((_elapsedMs: number, _methodName: string) => {});
    notify(handler, 12, 'load');
    assert.deepEqual(argumentsOf(handler), [[12, 'load']]);
  });

  it('reports a handler that throws instead of propagating the error', (t) => {
    const consoleError = t.mock.method(console, 'error', () => {});
    const failure = new Error('broken handler');

    notify(() => {
      throw failure;
    });

    assert.deepEqual(argumentsOf(consoleError), [['performance-decorators: a handler threw', failure]]);
  });
});
