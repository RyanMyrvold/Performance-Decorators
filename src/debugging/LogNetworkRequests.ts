import type { MethodDecorator } from '../types.js';
import { notify } from '../utilities/notify.js';
import { observe } from '../utilities/observe.js';

/** `start` and `end` are `performance.now()` readings in milliseconds. */
export interface NetworkLogEntry {
  method: string;
  url: string;
  start: number;
  end: number;
  /** The HTTP status, or 0 when the request failed without a response. */
  status: number;
  /** The HTTP status text, or the failure reason when there was no response. */
  statusText: string;
}

export type NetworkLogHandler = (entry: NetworkLogEntry) => void;

interface FetchPatch {
  /** Handlers in use, each with the number of running calls that need it. */
  readonly activeHandlers: Map<NetworkLogHandler, number>;
  readonly restore: () => void;
}

let currentPatch: FetchPatch | undefined;

const logRequest: NetworkLogHandler = ({ method, url, start, end, status, statusText }) =>
  console.log(`${method} ${url}: ${status} ${statusText} (${(end - start).toFixed(2)} ms)`);

function describeRequest(
  input: RequestInfo | URL,
  init?: RequestInit,
): Pick<NetworkLogEntry, 'method' | 'url'> {
  const request = input instanceof Request ? input : undefined;
  return {
    method: (init?.method ?? request?.method ?? 'GET').toUpperCase(),
    url: request?.url ?? String(input),
  };
}

function describeOutcome(
  outcome: PromiseSettledResult<unknown>,
): Pick<NetworkLogEntry, 'status' | 'statusText'> {
  if (outcome.status === 'rejected') return { status: 0, statusText: String(outcome.reason) };
  const { status, statusText } = outcome.value as Response;
  return { status, statusText };
}

function patchFetch(): FetchPatch {
  const originalFetch = globalThis.fetch;
  const activeHandlers: FetchPatch['activeHandlers'] = new Map();

  const patchedFetch: typeof fetch = (input, init) => {
    // Captured now so a request that outlives the decorated call is still logged.
    const handlers = [...activeHandlers.keys()];
    const start = performance.now();

    return observe(
      () => originalFetch(input, init),
      (outcome) => {
        const end = performance.now();
        const entry = { ...describeRequest(input, init), start, end, ...describeOutcome(outcome) };
        for (const handler of handlers) notify(handler, entry);
      },
    );
  };

  globalThis.fetch = patchedFetch;
  return {
    activeHandlers,
    restore: () => {
      // If something else has patched fetch since, undoing ours would discard theirs.
      if (globalThis.fetch === patchedFetch) globalThis.fetch = originalFetch;
    },
  };
}

/** Logs every request until the returned function is called. */
function startLogging(handler: NetworkLogHandler): () => void {
  currentPatch ??= patchFetch();
  const { activeHandlers, restore } = currentPatch;
  activeHandlers.set(handler, (activeHandlers.get(handler) ?? 0) + 1);

  return () => {
    const remainingCalls = (activeHandlers.get(handler) ?? 0) - 1;
    if (remainingCalls > 0) activeHandlers.set(handler, remainingCalls);
    else activeHandlers.delete(handler);

    if (activeHandlers.size === 0) {
      restore();
      currentPatch = undefined;
    }
  };
}

/**
 * Logs every `fetch` request made while the method runs.
 * `fetch` is patched globally for that time, so requests from other code running concurrently are logged too.
 *
 * @param handler Receives one entry per request. Logs to the console by default.
 */
export function LogNetworkRequests(handler: NetworkLogHandler = logRequest): MethodDecorator {
  return (method) =>
    function (...args) {
      const stopLogging = startLogging(handler);
      return observe(() => method.apply(this, args), stopLogging);
    };
}
