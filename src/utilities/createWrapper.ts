import type { AnyArgs, GetterWrapper, LeadingArgs, MethodWrapper } from '../types.js';

type CallHandler<Args> = (invoke: () => unknown, instance: object, args: Args) => unknown;

type Wrapper<Args extends unknown[]> = MethodWrapper<LeadingArgs<Args>> & GetterWrapper;

type AnyFunction = (this: object, ...args: unknown[]) => unknown;

type DecoratorArgs =
  | [original: AnyFunction, context: ClassMethodDecoratorContext, descriptor?: undefined]
  | [target: object, name: string | symbol, descriptor: PropertyDescriptor];

/**
 * Creates a decorator for methods and getters, for both standard and `experimentalDecorators` projects.
 *
 * @param createHandler Runs once for each decorated method, so its scope can hold that method's state.
 * The handler it returns runs in place of each call, and can run the original through `invoke`.
 */
export function createWrapper<Args extends unknown[] = AnyArgs>(
  createHandler: (methodName: string) => CallHandler<Args>,
): Wrapper<Args> {
  const wrap = (original: AnyFunction, name: string): AnyFunction => {
    const handleCall = createHandler(name);
    const wrapper: AnyFunction = function (...args) {
      return handleCall(() => original.apply(this, args), this, args as Args);
    };

    // Lets frameworks such as NestJS still find the metadata they stored on the original.
    Object.setPrototypeOf(wrapper, original);
    return Object.defineProperties(wrapper, {
      name: { value: original.name, configurable: true },
      length: { value: original.length, configurable: true },
    });
  };

  const decorate = (...[target, context, descriptor]: DecoratorArgs): AnyFunction | undefined => {
    if (descriptor === undefined) return wrap(target, String(context.name));

    const name = String(context);
    if (descriptor.get) descriptor.get = wrap(descriptor.get, name);
    else descriptor.value = wrap(descriptor.value, name);
    return undefined;
  };
  return decorate as Wrapper<Args>;
}
