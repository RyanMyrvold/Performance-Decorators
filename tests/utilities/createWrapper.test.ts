import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createWrapper } from '../../src/utilities/createWrapper.js';

const exclaim = createWrapper((methodName) => (invoke) => `${methodName}: ${invoke()}!`);

/** Applies a decorator the way TypeScript does with `experimentalDecorators`. */
function decorateLegacy(target: object, name: string, decorator: typeof exclaim): void {
  const descriptor = Object.getOwnPropertyDescriptor(target, name) ?? {};
  decorator(target, name, descriptor);
  Object.defineProperty(target, name, descriptor);
}

describe('createWrapper', () => {
  it('wraps methods and getters, keeping the instance and arguments', () => {
    class Greeter {
      constructor(readonly name: string) {}

      @exclaim
      greet(greeting: string) {
        return `${greeting} ${this.name}`;
      }

      @exclaim
      get title() {
        return this.name;
      }
    }

    const greeter = new Greeter('Ada');
    assert.equal(greeter.greet('hello'), 'greet: hello Ada!');
    assert.equal(greeter.title, 'title: Ada!');
  });

  it('works with experimentalDecorators', () => {
    class Greeter {
      constructor(readonly name: string) {}
      greet(greeting: string) {
        return `${greeting} ${this.name}`;
      }
      get title() {
        return this.name;
      }
    }
    decorateLegacy(Greeter.prototype, 'greet', exclaim);
    decorateLegacy(Greeter.prototype, 'title', exclaim);

    const greeter = new Greeter('Ada');
    assert.equal(greeter.greet('hello'), 'greet: hello Ada!');
    assert.equal(greeter.title, 'title: Ada!');
  });

  it('gives each decorated method its own state', () => {
    const count = createWrapper(() => {
      let calls = 0;
      return () => ++calls;
    });
    class Counter {
      @count
      a() {}
      @count
      b() {}
    }

    const counter = new Counter();
    assert.deepEqual([counter.a(), counter.a(), counter.b()], [1, 2, 1]);
  });

  it('looks like the original method to other code', () => {
    const route = Symbol('route');
    const method = Object.assign(function load(_id: string, _options: object) {}, { [route]: '/load' });
    class Controller {}
    Object.defineProperty(Controller.prototype, 'load', { value: method, configurable: true });
    decorateLegacy(Controller.prototype, 'load', exclaim);

    const wrapped = Reflect.get(Controller.prototype, 'load');
    assert.notEqual(wrapped, method);
    assert.deepEqual([wrapped.name, wrapped.length, wrapped[route]], ['load', 2, '/load']);
  });
});
