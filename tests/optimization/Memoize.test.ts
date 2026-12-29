import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Memoize } from '../../src/optimization/Memoize.js';
import { useFakeClock } from '../support/useFakeClock.js';

describe('Memoize', () => {
  it('computes each distinct set of arguments once', () => {
    class Calculator {
      computations = 0;

      @Memoize()
      add(a: number, b: number) {
        this.computations++;
        return a + b;
      }
    }

    const calculator = new Calculator();
    assert.equal(calculator.add(3, 4), 7);
    assert.equal(calculator.add(5, 6), 11);
    assert.equal(calculator.add(3, 4), 7);
    assert.equal(calculator.computations, 2);
  });

  it('caches undefined results', () => {
    class Service {
      computations = 0;

      @Memoize()
      initialize() {
        this.computations++;
      }
    }

    const service = new Service();
    service.initialize();
    service.initialize();
    assert.equal(service.computations, 1);
  });

  it('keeps instances and methods separate, even when they share a decorator', () => {
    const memoize = Memoize();
    class Service {
      constructor(readonly name: string) {}

      @memoize
      greet() {
        return `hello ${this.name}`;
      }

      @memoize
      dismiss() {
        return `goodbye ${this.name}`;
      }
    }

    const ada = new Service('Ada');
    assert.equal(ada.greet(), 'hello Ada');
    assert.equal(ada.dismiss(), 'goodbye Ada');
    assert.equal(new Service('Grace').greet(), 'hello Grace');
  });

  it('never returns the result of different arguments', () => {
    class Service {
      @Memoize()
      describe(value: unknown) {
        return value instanceof Map ? `map of ${value.size}` : String(value);
      }
    }

    const service = new Service();
    assert.equal(service.describe(null), 'null');
    assert.equal(service.describe(undefined), 'undefined');
    assert.equal(service.describe(Number.NaN), 'NaN');
    assert.equal(service.describe(new Map()), 'map of 0');
    assert.equal(service.describe(new Map([[1, 1]])), 'map of 1');
  });

  it('uses a custom key', () => {
    class Service {
      computations = 0;

      @Memoize({ createKey: (user: { id: number }) => user.id })
      load(user: { id: number }) {
        return `${user.id} loaded ${++this.computations}`;
      }
    }

    const service = new Service();
    assert.equal(service.load({ id: 1 }), '1 loaded 1');
    assert.equal(service.load({ id: 1 }), '1 loaded 1');
    assert.equal(service.load({ id: 2 }), '2 loaded 2');
  });

  it('shares a pending promise but does not cache failures', async () => {
    class Service {
      attempts = 0;

      @Memoize()
      async load() {
        if (++this.attempts === 1) throw new Error('offline');
        return 'loaded';
      }
    }

    const service = new Service();
    const outcomes = await Promise.allSettled([service.load(), service.load()]);
    assert.deepEqual(
      outcomes.map((outcome) => outcome.status),
      ['rejected', 'rejected'],
    );
    assert.equal(service.attempts, 1);
    assert.equal(await service.load(), 'loaded');
  });

  it('computes again once a result is too old', (t) => {
    const advance = useFakeClock(t);
    class Service {
      computations = 0;

      @Memoize({ maxAgeMs: 100 })
      load() {
        return ++this.computations;
      }
    }

    const service = new Service();
    assert.equal(service.load(), 1);
    advance(99);
    assert.equal(service.load(), 1);
    advance(1);
    assert.equal(service.load(), 2);
  });

  it('keeps a renewed result when the expired one fails late', async (t) => {
    const advance = useFakeClock(t);
    const pending = [Promise.withResolvers<string>(), Promise.withResolvers<string>()] as const;
    class Service {
      attempts = 0;

      @Memoize({ maxAgeMs: 100 })
      async load() {
        return pending[this.attempts++ as 0 | 1].promise;
      }
    }

    const service = new Service();
    const expired = service.load();
    advance(100);
    const renewed = service.load();
    pending[0].reject(new Error('offline'));
    await assert.rejects(expired);

    assert.equal(service.load(), renewed);
    assert.equal(service.attempts, 2);
  });

  it('drops the oldest result beyond the maximum number of entries', () => {
    class Service {
      computed: number[] = [];

      @Memoize({ maxEntries: 2 })
      load(id: number) {
        this.computed.push(id);
        return id;
      }
    }

    const service = new Service();
    for (const id of [1, 2, 3, 3, 2, 1]) service.load(id);
    assert.deepEqual(service.computed, [1, 2, 3, 1]);
  });

  it('rejects invalid options', () => {
    assert.throws(() => Memoize({ maxAgeMs: -1 }), RangeError);
    assert.throws(() => Memoize({ maxEntries: 0 }), RangeError);
  });
});
