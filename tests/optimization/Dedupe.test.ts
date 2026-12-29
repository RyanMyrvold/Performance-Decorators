import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Dedupe } from '../../src/optimization/Dedupe.js';

class Api {
  requests: number[] = [];

  @Dedupe()
  async load(id: number) {
    this.requests.push(id);
    await Promise.resolve();
    if (id < 0) throw new Error('not found');
    return { id };
  }

  @Dedupe((id: number) => id)
  async loadWithSignal(id: number, _signal: AbortSignal) {
    this.requests.push(id);
  }
}

describe('Dedupe', () => {
  it('shares one run between overlapping calls with the same arguments', async () => {
    const api = new Api();
    const [a, b, other] = await Promise.all([api.load(1), api.load(1), api.load(2)]);

    assert.equal(a, b);
    assert.deepEqual(other, { id: 2 });
    assert.deepEqual(api.requests, [1, 2]);
  });

  it('runs again once the shared run has settled, even after a failure', async () => {
    const api = new Api();
    await api.load(1);
    await api.load(1);
    await assert.rejects(api.load(-1), { message: 'not found' });
    await assert.rejects(api.load(-1), { message: 'not found' });
    assert.deepEqual(api.requests, [1, 1, -1, -1]);
  });

  it('keeps instances separate', async () => {
    const [a, b] = [new Api(), new Api()];
    await Promise.all([a.load(1), b.load(1)]);
    assert.deepEqual([a.requests, b.requests], [[1], [1]]);
  });

  it('uses a custom key', async () => {
    const api = new Api();
    await Promise.all([
      api.loadWithSignal(1, new AbortController().signal),
      api.loadWithSignal(1, new AbortController().signal),
    ]);
    assert.deepEqual(api.requests, [1]);
  });
});
