import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { observe } from '../../src/utilities/observe.js';
import { argumentsOf } from '../support/argumentsOf.js';

describe('observe', () => {
  const failure = new Error('failed');

  it('reports and returns a value', (t) => {
    const onSettled = t.mock.fn();
    assert.equal(
      observe(() => 42, onSettled),
      42,
    );
    assert.deepEqual(argumentsOf(onSettled), [[{ status: 'fulfilled', value: 42 }]]);
  });

  it('reports and rethrows an error', (t) => {
    const onSettled = t.mock.fn();
    const fail = () => {
      throw failure;
    };

    assert.throws(() => observe(fail, onSettled), failure);
    assert.deepEqual(argumentsOf(onSettled), [[{ status: 'rejected', reason: failure }]]);
  });

  it('waits for a promise to resolve', async (t) => {
    const onSettled = t.mock.fn();
    const result = observe(async () => 42, onSettled);

    assert.equal(onSettled.mock.callCount(), 0);
    assert.equal(await result, 42);
    assert.deepEqual(argumentsOf(onSettled), [[{ status: 'fulfilled', value: 42 }]]);
  });

  it('waits for a promise to reject', async (t) => {
    const onSettled = t.mock.fn();
    await assert.rejects(
      observe(() => Promise.reject(failure), onSettled),
      failure,
    );
    assert.deepEqual(argumentsOf(onSettled), [[{ status: 'rejected', reason: failure }]]);
  });
});
