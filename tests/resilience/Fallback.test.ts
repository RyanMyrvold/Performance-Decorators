import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Fallback } from '../../src/resilience/Fallback.js';
import { argumentsOf } from '../support/argumentsOf.js';

describe('Fallback', () => {
  const failure = new Error('failed');

  it('replaces a failed result, using the error', async (t) => {
    const createFallback = t.mock.fn((_error: unknown) => 'fallback');
    class Service {
      @Fallback(createFallback)
      read(): string {
        throw failure;
      }

      @Fallback(createFallback)
      async load(): Promise<string> {
        throw failure;
      }
    }

    assert.equal(new Service().read(), 'fallback');
    assert.equal(await new Service().load(), 'fallback');
    assert.deepEqual(
      argumentsOf(createFallback).map(([error]) => error),
      [failure, failure],
    );
  });

  it('leaves successful results alone', async () => {
    class Service {
      @Fallback(() => 'fallback')
      read() {
        return 'read';
      }

      @Fallback(() => 'fallback')
      async load() {
        return 'loaded';
      }
    }

    assert.equal(new Service().read(), 'read');
    assert.equal(await new Service().load(), 'loaded');
  });

  it('can replace the error instead', () => {
    class Service {
      @Fallback((error) => {
        throw new TypeError('invalid document', { cause: error });
      })
      parse(): unknown {
        throw failure;
      }
    }

    assert.throws(() => new Service().parse(), {
      name: 'TypeError',
      message: 'invalid document',
      cause: failure,
    });
  });
});
