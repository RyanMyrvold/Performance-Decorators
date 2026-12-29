export function assertNonNegative(label: string, value: number): void {
  // Negated so that NaN fails too.
  if (!(value >= 0)) throw new RangeError(`${label} must be a non-negative number, received ${value}.`);
}
