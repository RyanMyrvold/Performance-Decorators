import type { Mock } from 'node:test';

/** Lists the arguments of every call made to a mock, in order. */
// biome-ignore lint/complexity/noBannedTypes: matches the constraint of `Mock`
export function argumentsOf(mocked: Mock<Function>): unknown[][] {
  return mocked.mock.calls.map((call) => [...call.arguments]);
}
