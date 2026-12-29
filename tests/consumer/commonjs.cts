// CommonJS files must resolve every entry point too.
import { Memoize } from 'performance-decorators';
import { LogExecutionTime } from 'performance-decorators/debugging';
import { Debounce } from 'performance-decorators/optimization';
import { AutoRetry } from 'performance-decorators/resilience';

export const decorators = [Memoize, LogExecutionTime, Debounce, AutoRetry];
