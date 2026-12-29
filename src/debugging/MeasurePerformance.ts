import type { MethodWrapper } from '../types.js';
import { createWrapper } from '../utilities/createWrapper.js';
import { observe } from '../utilities/observe.js';

/**
 * Records each call with `performance.measure`, so it shows up in the performance panel of browser developer
 * tools and in any `PerformanceObserver`.
 *
 * @param label The name of the recorded measure. Defaults to the method name.
 */
export function MeasurePerformance(label?: string): MethodWrapper {
  return createWrapper((methodName) => {
    const measureName = label ?? methodName;

    return (invoke) => {
      const start = performance.now();
      return observe(invoke, () => {
        performance.measure(measureName, { start });
        // Observers and developer tools already have the entry, and keeping it would use ever more memory.
        performance.clearMeasures(measureName);
      });
    };
  });
}
