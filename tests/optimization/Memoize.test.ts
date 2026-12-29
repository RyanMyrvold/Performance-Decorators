import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Memoize } from '../../src/optimization/Memoize.js';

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

      @Memoize((user: { id: number }) => user.id)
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
});
