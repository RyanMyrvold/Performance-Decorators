import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LazyLoad } from '../../src/optimization/LazyLoad.js';

describe('LazyLoad', () => {
  it('computes a getter once per instance', () => {
    class Config {
      computations = 0;

      @LazyLoad()
      get settings() {
        this.computations++;
        return { debug: true };
      }
    }

    const config = new Config();
    assert.equal(config.computations, 0);
    assert.equal(config.settings, config.settings);
    assert.equal(config.computations, 1);
    assert.notEqual(new Config().settings, config.settings);
  });

  it('computes a method once, even when the value is undefined', () => {
    class Config {
      computations = 0;

      @LazyLoad()
      initialize(): undefined {
        this.computations++;
      }
    }

    const config = new Config();
    config.initialize();
    config.initialize();
    assert.equal(config.computations, 1);
  });

  it('shares one promise between concurrent uses', async () => {
    class Config {
      computations = 0;

      @LazyLoad()
      async load() {
        return ++this.computations;
      }
    }

    const config = new Config();
    assert.deepEqual(await Promise.all([config.load(), config.load()]), [1, 1]);
  });

  it('computes again after a failure', async () => {
    class Config {
      attempts = 0;

      @LazyLoad()
      get value() {
        if (++this.attempts === 1) throw new Error('not ready');
        return 'ready';
      }

      @LazyLoad()
      async load() {
        if (++this.attempts === 1) throw new Error('offline');
        return 'loaded';
      }
    }

    const synchronous = new Config();
    assert.throws(() => synchronous.value, { message: 'not ready' });
    assert.equal(synchronous.value, 'ready');

    const asynchronous = new Config();
    await assert.rejects(asynchronous.load(), { message: 'offline' });
    assert.equal(await asynchronous.load(), 'loaded');
  });

  it('does not share values through the prototype chain', () => {
    class Config {
      constructor(readonly name: string) {}

      @LazyLoad()
      get label() {
        return `${this.name} config`;
      }
    }

    const parent = new Config('parent');
    const child: Config = Object.create(parent, { name: { value: 'child' } });
    assert.equal(parent.label, 'parent config');
    assert.equal(child.label, 'child config');
  });

  it('leaves the instance unchanged', () => {
    class Config {
      @LazyLoad()
      get value() {
        return 1;
      }
    }

    const config = Object.freeze(new Config());
    assert.equal(config.value, 1);
    assert.deepEqual(Reflect.ownKeys(config), []);
  });
});
