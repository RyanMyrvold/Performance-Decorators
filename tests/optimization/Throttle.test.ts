import assert from 'node:assert/strict';
import { describe, it, type TestContext } from 'node:test';
import { Throttle } from '../../src/optimization/Throttle.js';
import { argumentsOf } from '../support/argumentsOf.js';
import { useFakeClock } from '../support/useFakeClock.js';

const createScroller = (t: TestContext) => {
  const run = t.mock.fn((_position: number) => {});
  class Scroller {
    @Throttle(200)
    scroll(position: number) {
      run(position);
    }
  }
  return { Scroller, run };
};

describe('Throttle', () => {
  it('runs the first call immediately and the last one when the window ends', (t) => {
    const advance = useFakeClock(t);
    const { Scroller, run } = createScroller(t);
    const scroller = new Scroller();

    scroller.scroll(1);
    assert.deepEqual(argumentsOf(run), [[1]]);

    scroller.scroll(2);
    advance(150);
    scroller.scroll(3);
    advance(49);
    assert.deepEqual(argumentsOf(run), [[1]]);

    advance(1);
    assert.deepEqual(argumentsOf(run), [[1], [3]]);
  });

  it('starts a new window after a delayed run', (t) => {
    const advance = useFakeClock(t);
    const { Scroller, run } = createScroller(t);
    const scroller = new Scroller();

    scroller.scroll(1);
    scroller.scroll(2);
    advance(200);
    scroller.scroll(3);
    assert.deepEqual(argumentsOf(run), [[1], [2]]);

    advance(200);
    assert.deepEqual(argumentsOf(run), [[1], [2], [3]]);
  });

  it('runs immediately again once a window passes without calls', (t) => {
    const advance = useFakeClock(t);
    const { Scroller, run } = createScroller(t);
    const scroller = new Scroller();

    scroller.scroll(1);
    advance(200);
    scroller.scroll(2);
    assert.deepEqual(argumentsOf(run), [[1], [2]]);
  });

  it('throttles each instance separately', (t) => {
    useFakeClock(t);
    const { Scroller, run } = createScroller(t);

    new Scroller().scroll(1);
    new Scroller().scroll(2);
    assert.deepEqual(argumentsOf(run), [[1], [2]]);
  });

  it('gives every call the result of the run it led to', async (t) => {
    const advance = useFakeClock(t);
    class Service {
      @Throttle(200)
      async save(version: number) {
        return `saved ${version}`;
      }
    }

    const service = new Service();
    const results = Promise.all([service.save(1), service.save(2), service.save(3)]);
    advance(200);
    assert.deepEqual(await results, ['saved 1', 'saved 3', 'saved 3']);
  });

  it('keeps working after a run fails', async (t) => {
    const advance = useFakeClock(t);
    class Service {
      @Throttle(200)
      async save(isValid: boolean) {
        if (!isValid) throw new Error('invalid');
        return 'saved';
      }
    }

    const service = new Service();
    await assert.rejects(service.save(false), { message: 'invalid' });
    const delayed = service.save(false);
    advance(200);
    await assert.rejects(delayed, { message: 'invalid' });

    advance(200);
    assert.equal(await service.save(true), 'saved');
  });

  it('rejects an invalid window', () => {
    assert.throws(() => Throttle(-1), RangeError);
  });
});
