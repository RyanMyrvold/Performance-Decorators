import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { assertNonNegative } from '../../src/utilities/assertNonNegative.js';

describe('assertNonNegative', () => {
  it('accepts zero and positive numbers', () => {
    for (const value of [0, 0.5, 100, Number.POSITIVE_INFINITY]) assertNonNegative('delay', value);
  });

  it('rejects negative numbers and NaN', () => {
    for (const value of [-1, Number.NaN]) {
      assert.throws(() => assertNonNegative('delay', value), {
        name: 'RangeError',
        message: `delay must be a non-negative number, received ${value}.`,
      });
    }
  });
});
