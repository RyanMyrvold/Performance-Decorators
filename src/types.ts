export type Method<This, Args extends unknown[], Return> = (this: This, ...args: Args) => Return;

export type MethodContext<This, Args extends unknown[], Return> = ClassMethodDecoratorContext<
  This,
  Method<This, Args, Return>
>;

/** Replaces a method with one of the same signature. */
export type MethodDecorator = <This extends object, Args extends unknown[], Return>(
  method: Method<This, Args, Return>,
  context: MethodContext<This, Args, Return>,
) => Method<This, Args, Return>;

/** Replaces a method with one that always returns a promise, so it rejects methods returning a plain value. */
export type AsyncMethodDecorator = <This extends object, Args extends unknown[], Return>(
  method: Method<This, Args, Return | Promise<Return>>,
  context: MethodContext<This, Args, Return | Promise<Return>>,
) => Method<This, Args, Promise<Return>>;
