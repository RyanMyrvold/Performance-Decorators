import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { setImmediate as nextMacrotask } from 'node:timers/promises';
import { LimitConcurrency } from '../../src/optimization/LimitConcurrency.js';

class Worker {
  running = 0;
  mostRunning = 0;
  started: number[] = [];

  @LimitConcurrency(2)
  async work(id: number) {
    this.started.push(id);
    this.mostRunning = Math.max(this.mostRunning, ++this.running);
    await nextMacrotask();
    this.running--;
    if (id < 0) throw new Error('failed');
    return id;
  }
}

describe('LimitConcurrency', () => {
  it('runs calls in order, up to the limit at a time', async () => {
    const worker = new Worker();
    const ids = [1, 2, 3, 4, 5];

    assert.deepEqual(await Promise.all(ids.map((id) => worker.work(id))), ids);
    assert.deepEqual(worker.started, ids);
    assert.equal(worker.mostRunning, 2);
  });

  it('frees the place of a call that fails', async () => {
    const worker = new Worker();
    const outcomes = await Promise.allSettled([-1, -2, -3, 4].map((id) => worker.work(id)));

    assert.deepEqual(
      outcomes.map(({ status }) => status),
      ['rejected', 'rejected', 'rejected', 'fulfilled'],
    );
    assert.equal(await worker.work(5), 5);
  });

  it('limits each instance separately', async () => {
    const [a, b] = [new Worker(), new Worker()];
    const calls = [a.work(1), a.work(2), b.work(1), b.work(2)];
    assert.equal(a.running + b.running, 4);
    await Promise.all(calls);
  });

  it('rejects an invalid limit', () => {
    assert.throws(() => LimitConcurrency(0), RangeError);
  });
});
