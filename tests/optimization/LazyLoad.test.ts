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

  it('caches an undefined value', () => {
    class Config {
      computations = 0;

      @LazyLoad()
      get missing() {
        this.computations++;
        return undefined;
      }
    }

    const config = new Config();
    assert.equal(config.missing, undefined);
    assert.equal(config.missing, undefined);
    assert.equal(config.computations, 1);
  });

  it('shares one promise between concurrent uses', async () => {
    class Config {
      computations = 0;

      @LazyLoad()
      get connection() {
        return Promise.resolve(++this.computations);
      }
    }

    const config = new Config();
    assert.deepEqual(await Promise.all([config.connection, config.connection]), [1, 1]);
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
      get connection() {
        return ++this.attempts === 1 ? Promise.reject(new Error('offline')) : Promise.resolve('connected');
      }
    }

    const synchronous = new Config();
    assert.throws(() => synchronous.value, { message: 'not ready' });
    assert.equal(synchronous.value, 'ready');

    const asynchronous = new Config();
    await assert.rejects(asynchronous.connection, { message: 'offline' });
    assert.equal(await asynchronous.connection, 'connected');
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
