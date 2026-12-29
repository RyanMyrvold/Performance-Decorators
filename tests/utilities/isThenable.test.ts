import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isThenable } from '../../src/utilities/isThenable.js';

describe('isThenable', () => {
  it('accepts promises and custom thenables', () => {
    assert.equal(isThenable(Promise.resolve()), true);
    // biome-ignore lint/suspicious/noThenProperty: a custom thenable is the case under test
    assert.equal(isThenable({ then: () => {} }), true);
  });

  it('rejects everything else', () => {
    // biome-ignore lint/suspicious/noThenProperty: a lookalike is the case under test
    for (const value of [undefined, null, 0, '', {}, { then: true }]) assert.equal(isThenable(value), false);
  });
});
