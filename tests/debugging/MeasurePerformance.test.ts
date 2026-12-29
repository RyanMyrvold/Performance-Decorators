import assert from 'node:assert/strict';
import { PerformanceObserver } from 'node:perf_hooks';
import { describe, it, type TestContext } from 'node:test';
import { setImmediate as nextMacrotask } from 'node:timers/promises';
import { MeasurePerformance } from '../../src/debugging/MeasurePerformance.js';

function collectMeasures(t: TestContext): PerformanceEntry[] {
  const measures: PerformanceEntry[] = [];
  const observer = new PerformanceObserver((list) => measures.push(...list.getEntries()));
  observer.observe({ entryTypes: ['measure'] });
  t.after(() => observer.disconnect());
  return measures;
}

describe('MeasurePerformance', () => {
  it('sends each call to performance observers, whether it succeeds or fails', async (t) => {
    const measures = collectMeasures(t);
    class Service {
      @MeasurePerformance()
      parse() {
        return 'parsed';
      }

      @MeasurePerformance('service: load')
      async load() {
        await nextMacrotask();
        throw new Error('offline');
      }
    }

    assert.equal(new Service().parse(), 'parsed');
    await assert.rejects(new Service().load(), { message: 'offline' });
    await nextMacrotask();

    assert.deepEqual(
      measures.map(({ name }) => name),
      ['parse', 'service: load'],
    );
    assert.ok(measures.every(({ duration }) => duration > 0));
  });

  it('does not let entries pile up', () => {
    class Service {
      @MeasurePerformance()
      work() {}
    }

    new Service().work();
    assert.deepEqual(performance.getEntriesByType('measure'), []);
  });
});
