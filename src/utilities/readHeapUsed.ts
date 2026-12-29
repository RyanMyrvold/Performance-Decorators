/** Chromium-only and absent from the DOM typings. */
interface PerformanceWithMemory extends Performance {
  readonly memory?: { readonly usedJSHeapSize: number };
}

/** Returns the heap size in bytes, or `undefined` where the runtime does not expose it. */
export function readHeapUsed(): number | undefined {
  if (typeof process !== 'undefined' && typeof process.memoryUsage === 'function') {
    return process.memoryUsage().heapUsed;
  }
  return (performance as PerformanceWithMemory).memory?.usedJSHeapSize;
}
