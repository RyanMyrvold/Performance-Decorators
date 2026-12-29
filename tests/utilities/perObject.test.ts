import assert from 'node:assert/strict';
import { it } from 'node:test';
import { perObject } from '../../src/utilities/perObject.js';

it('perObject creates one value per object, on first use', (t) => {
  const create = t.mock.fn(() => ({}));
  const valueFor = perObject(create);
  const [a, b] = [{}, {}];

  assert.equal(create.mock.callCount(), 0);
  assert.equal(valueFor(a), valueFor(a));
  assert.notEqual(valueFor(a), valueFor(b));
  assert.equal(create.mock.callCount(), 2);
});
