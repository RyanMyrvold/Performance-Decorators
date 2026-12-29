/** Throws a `RangeError` for values below the minimum, and for NaN. */
export function assertAtLeast(minimum: number, label: string, value: number): void {
  if (!(value >= minimum)) throw new RangeError(`${label} must be at least ${minimum}, received ${value}.`);
}
