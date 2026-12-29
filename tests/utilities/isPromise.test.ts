import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';
import { isPromise } from '../../src/utilities/isPromise.js';

describe('isPromise', () => {
  it('accepts promises, including subclasses and those from other realms', () => {
    class CustomPromise<Value> extends Promise<Value> {}
    const promises = [Promise.resolve(), CustomPromise.resolve(), runInNewContext('Promise.resolve()')];
    for (const promise of promises) assert.equal(isPromise(promise), true);
  });

  it('rejects everything else, including lazy query builders', () => {
    // biome-ignore lint/suspicious/noThenProperty: a query builder is the case under test
    const queryBuilder = { where: () => queryBuilder, then: () => {} };
    for (const value of [undefined, null, 0, '', {}, queryBuilder]) assert.equal(isPromise(value), false);
  });
});
