import assert from 'node:assert/strict';
import { describe, it, type TestContext } from 'node:test';
import { readHeapUsed } from '../../src/utilities/readHeapUsed.js';
import { useFakeHeap } from '../support/useFakeHeap.js';

function simulateBrowser(t: TestContext, memory?: { usedJSHeapSize: number }): void {
  const { process } = globalThis;
  Reflect.deleteProperty(globalThis, 'process');
  Object.defineProperty(performance, 'memory', { value: memory, configurable: true });

  t.after(() => {
    globalThis.process = process;
    Reflect.deleteProperty(performance, 'memory');
  });
}

describe('readHeapUsed', () => {
  it('reads the Node.js heap', (t) => {
    useFakeHeap(t, 1024);
    assert.equal(readHeapUsed(), 1024);
  });

  it('reads the browser heap', (t) => {
    simulateBrowser(t, { usedJSHeapSize: 2048 });
    assert.equal(readHeapUsed(), 2048);
  });

  it('returns undefined when the browser does not expose its heap', (t) => {
    simulateBrowser(t);
    assert.equal(readHeapUsed(), undefined);
  });
});
