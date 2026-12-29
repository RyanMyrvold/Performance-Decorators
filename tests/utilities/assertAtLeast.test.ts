import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { assertAtLeast } from '../../src/utilities/assertAtLeast.js';

describe('assertAtLeast', () => {
  it('accepts the minimum and anything above it', () => {
    for (const value of [1, 1.5, 100, Number.POSITIVE_INFINITY]) assertAtLeast(1, 'limit', value);
  });

  it('rejects smaller numbers and NaN', () => {
    for (const value of [0, -1, Number.NaN]) {
      assert.throws(() => assertAtLeast(1, 'limit', value), {
        name: 'RangeError',
        message: `limit must be at least 1, received ${value}.`,
      });
    }
  });
});
