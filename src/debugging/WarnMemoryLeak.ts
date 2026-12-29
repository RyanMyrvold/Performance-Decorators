import { assertNonNegative } from '../utilities/assertNonNegative.js';
import { notify } from '../utilities/notify.js';
import { readHeapUsed } from '../utilities/readHeapUsed.js';

const BYTES_PER_MB = 1024 * 1024;

// TypeScript only accepts `any[]` as the constructor parameters of a mixin base.
// biome-ignore lint/suspicious/noExplicitAny: see above
type Constructor = abstract new (...args: any[]) => object;

interface MonitorOptions {
  checkIntervalMs: number;
  thresholdPercent: number;
  handler: (message: string) => void;
}

function monitorHeapGrowth(instance: object, options: MonitorOptions): void {
  const baseline = readHeapUsed();
  if (baseline === undefined) return;

  const className = instance.constructor.name;
  // The timer must neither keep the instance from being collected nor keep the process running.
  const instanceRef = new WeakRef(instance);
  const timer = setInterval(() => {
    if (instanceRef.deref() === undefined) {
      clearInterval(timer);
      return;
    }

    const heapUsed = readHeapUsed() ?? baseline;
    const growthPercent = ((heapUsed - baseline) / baseline) * 100;
    if (growthPercent > options.thresholdPercent) {
      const heapMb = (heapUsed / BYTES_PER_MB).toFixed(1);
      notify(options.handler, `${className}: heap up ${growthPercent.toFixed(2)}% (${heapMb} MB).`);
    }
  }, options.checkIntervalMs);
  timer.unref?.();
}

/**
 * Warns when the heap has grown past a threshold since an instance was created.
 * Each instance is checked until it is garbage collected.
 *
 * @param checkIntervalMs How often to check the heap.
 * @param thresholdPercent How much growth to allow before warning.
 * @param handler Receives the warning. Logs to the console by default.
 */
export function WarnMemoryLeak(
  checkIntervalMs = 30_000,
  thresholdPercent = 20,
  handler: (message: string) => void = console.warn,
) {
  assertNonNegative('WarnMemoryLeak: checkIntervalMs', checkIntervalMs);
  assertNonNegative('WarnMemoryLeak: thresholdPercent', thresholdPercent);

  return <Class extends Constructor>(Base: Class): Class => {
    abstract class Monitored extends Base {
      // biome-ignore lint/suspicious/noExplicitAny: required of mixin constructors
      constructor(...args: any[]) {
        super(...args);
        monitorHeapGrowth(this, { checkIntervalMs, thresholdPercent, handler });
      }
    }

    Object.defineProperty(Monitored, 'name', { value: Base.name, configurable: true });
    return Monitored;
  };
}
