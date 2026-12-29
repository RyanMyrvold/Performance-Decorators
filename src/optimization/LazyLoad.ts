import type { Method, MethodContext } from '../types.js';
import { observe } from '../utilities/observe.js';

/**
 * Computes the value of a getter or zero-argument method once per instance, on first use.
 * A failure is not cached, so the next use computes the value again.
 */
export function LazyLoad() {
  return <This extends object, Value>(
    compute: Method<This, [], Value>,
    _context: ClassGetterDecoratorContext<This, NoInfer<Value>> | MethodContext<This, [], Value>,
  ): Method<This, [], Value> => {
    const values = new WeakMap<This, Value>();

    return function () {
      if (values.has(this)) return values.get(this) as Value;

      const value = observe(
        () => compute.call(this),
        (outcome) => {
          if (outcome.status === 'rejected') values.delete(this);
        },
      );
      values.set(this, value);
      return value;
    };
  };
}
