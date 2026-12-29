/** The parameters of any method. `unknown[]` would turn away methods that declare parameter types. */
export type AnyArgs = any[];

export type AnyMethod<This = any> = (this: This, ...args: AnyArgs) => unknown;

/** Any type. Naming the primitives keeps TypeScript from widening a literal such as 'guest' to string. */
export type AnyValue = string | number | bigint | boolean | symbol | object | null | void;

/** The parameters of any method that starts with `Args`. */
export type LeadingArgs<Args extends unknown[]> = [...Args, ...AnyArgs];

/** A method decorator that leaves the method's type exactly as declared. */
export interface MethodWrapper<Args extends unknown[] = AnyArgs, Return = unknown> {
  <This, Method extends (this: This, ...args: Args) => Return>(
    method: Method,
    context: ClassMethodDecoratorContext<This, Method>,
  ): Method;
  /** The form used by TypeScript's `experimentalDecorators`. */
  <Method extends (...args: Args) => Return>(
    target: object,
    name: string | symbol,
    descriptor: TypedPropertyDescriptor<Method>,
  ): void;
}

/** A method decorator for methods that return a promise or nothing, because the call may finish later. */
export type AsyncMethodWrapper<Args extends unknown[] = AnyArgs> = MethodWrapper<
  Args,
  Promise<unknown> | void
>;

/** A getter decorator that leaves the getter's type exactly as declared. */
export interface GetterWrapper {
  <This, Value>(
    getter: (this: This) => Value,
    context: ClassGetterDecoratorContext<This, Value>,
  ): (this: This) => Value;
  /** The form used by TypeScript's `experimentalDecorators`. */
  <Value>(target: object, name: string | symbol, descriptor: TypedPropertyDescriptor<Value>): void;
}

/** What may replace a method's result. For async methods, that includes the value without a promise. */
type Replacement<Method extends AnyMethod> =
  ReturnType<Method> extends Promise<infer Value> ? Value | ReturnType<Method> : ReturnType<Method>;

/** A method decorator that only accepts methods whose return type allows the fallback value. */
export interface FallbackWrapper<Value> {
  <This, Method extends AnyMethod<This>>(
    method: Method,
    context: ClassMethodDecoratorContext<This, Method>,
  ): [Value] extends [Replacement<Method>]
    ? Method
    : (...args: Parameters<Method>) => ReturnType<Method> | Value;
  /** The form used by TypeScript's `experimentalDecorators`. */
  <Method extends AnyMethod>(
    target: object,
    name: string | symbol,
    descriptor: TypedPropertyDescriptor<Method>,
  ): [Value] extends [Replacement<Method>] ? void : TypedPropertyDescriptor<() => Value>;
}
