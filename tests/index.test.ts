import assert from 'node:assert/strict';
import { it } from 'node:test';
import * as api from '../src/index.js';

it('exports exactly the public decorators', () => {
  assert.deepEqual(Object.keys(api).sort(), [
    'AutoRetry',
    'Debounce',
    'LazyLoad',
    'LogExecutionTime',
    'LogMemoryUsage',
    'LogMethodError',
    'LogNetworkRequests',
    'LogReturnValue',
    'Memoize',
    'Throttle',
    'WarnMemoryLeak',
    'WarnPerformanceThreshold',
  ]);
});
