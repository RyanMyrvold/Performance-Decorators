import type { GetterWrapper } from '../types.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { observe } from '../utilities/observe.js';

/**
 * Computes a getter's value once per instance, on first use.
 * A failure is not cached, so the next use computes the value again.
 */
export function LazyLoad(): GetterWrapper {
  return createWrapper(() => {
    const values = new WeakMap<object, unknown>();

    return (compute, instance) => {
      if (values.has(instance)) return values.get(instance);

      const value = observe(compute, (outcome) => {
        if (outcome.status === 'rejected') values.delete(instance);
      });
      values.set(instance, value);
      return value;
    };
  });
}
