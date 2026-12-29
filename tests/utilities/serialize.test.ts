import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { serialize } from '../../src/utilities/serialize.js';

class Point {
  constructor(readonly x: number) {}
}

describe('serialize', () => {
  it('gives equal plain data equal keys', () => {
    const createArguments = () => [1, 'a', true, null, undefined, 2n, new Date(0), { nested: [{ id: 1 }] }];
    assert.equal(serialize(createArguments()), serialize(createArguments()));
  });

  it('distinguishes values that JSON conflates or cannot represent', () => {
    const values = [
      null,
      undefined,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      'null',
      1,
      1n,
      '1',
      new Date(0),
      new Date(0).toJSON(),
      {},
      { a: undefined },
      [],
      [undefined],
      new Map(),
      new Map([[1, 2]]),
      new Set([1]),
      new Point(1),
      { x: 1 },
      Symbol('a'),
      Symbol('a'),
      Symbol.for('a'),
      () => 1,
      () => 1,
    ];
    assert.equal(new Set(values.map((value) => serialize(value))).size, values.length);
  });

  it('does not confuse separators inside strings with separators between values', () => {
    assert.notEqual(serialize(['a,b']), serialize(['a', 'b']));
    assert.notEqual(serialize(['a","b']), serialize(['a', 'b']));
  });

  it('gives a reference the same key every time', () => {
    for (const reference of [new Point(1), new Map(), () => {}, Symbol('a'), Symbol.for('a')]) {
      assert.equal(serialize(reference), serialize(reference));
    }
  });

  it('supports circular structures', () => {
    const createCircular = () => {
      const node: { self?: unknown } = {};
      node.self = node;
      return node;
    };
    const node = createCircular();

    assert.equal(serialize(node), serialize(node));
    assert.notEqual(serialize(node), serialize(createCircular()));
  });
});
