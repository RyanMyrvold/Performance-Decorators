/** Creates a value for each object on first use, without keeping the object alive. */
export function perObject<Value>(create: () => Value): (target: WeakKey) => Value {
  const values = new WeakMap<WeakKey, Value>();

  return (target) => {
    let value = values.get(target);
    if (value === undefined) {
      value = create();
      values.set(target, value);
    }
    return value;
  };
}
