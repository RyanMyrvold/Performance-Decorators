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

  it('keeps working after a delayed run throws', (t) => {
    const advance = useFakeClock(t);
    const run = t.mock.fn();
    class Service {
      @Throttle(200)
      work(shouldFail: boolean) {
        run();
        if (shouldFail) throw new Error('failed');
      }
    }

    const service = new Service();
    service.work(false);
    service.work(true);
    assert.throws(() => advance(200), { message: 'failed' });

    // Unlike a real timer, a mocked one stays queued after its callback throws.
    t.mock.timers.reset();
    t.mock.timers.enable({ apis: ['setTimeout'] });
    advance(200);
    service.work(false);
    assert.equal(run.mock.callCount(), 3);
  });

  it('rejects an invalid window', () => {
    assert.throws(() => Throttle(-1), RangeError);
  });
});
