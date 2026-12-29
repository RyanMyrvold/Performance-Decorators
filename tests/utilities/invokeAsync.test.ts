import assert from 'node:assert/strict';
import { it } from 'node:test';
import { invokeAsync } from '../../src/utilities/invokeAsync.js';

it('invokeAsync runs immediately and turns errors into rejections', async (t) => {
  const invoke = t.mock.fn(() => {
    throw new Error('failed');
  });

  const result = invokeAsync(invoke);
  assert.equal(invoke.mock.callCount(), 1);
  await assert.rejects(result, { message: 'failed' });
});
