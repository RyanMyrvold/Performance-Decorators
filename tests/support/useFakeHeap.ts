import type { TestContext } from 'node:test';

/** Makes the reported heap usage follow the `used` property of the returned object. */
export function useFakeHeap(t: TestContext, initialBytes: number): { used: number } {
  const heap = { used: initialBytes };
  const { memoryUsage } = process;

  // Not a mock: those record call stacks, which would keep monitored instances from being collected.
  process.memoryUsage = Object.assign(() => ({ ...memoryUsage(), heapUsed: heap.used }), memoryUsage);
  t.after(() => {
    process.memoryUsage = memoryUsage;
  });
  return heap;
}
