import assert from 'node:assert/strict';
import { it } from 'node:test';
import * as api from '../src/index.js';

it('exports exactly the public decorators', () => {
  assert.deepEqual(Object.keys(api).sort(), [
    'AutoRetry',
    'Debounce',
    'Dedupe',
    'Fallback',
    'LazyLoad',
    'LimitConcurrency',
    'LogExecutionTime',
    'LogMethodError',
    'LogNetworkRequests',
    'LogReturnValue',
    'MeasurePerformance',
    'Memoize',
    'Throttle',
    'Timeout',
    'WarnPerformanceThreshold',
  ]);
});
