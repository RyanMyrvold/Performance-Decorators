/** Invokes a function immediately, turning anything it throws into a rejection. */
export const invokeAsync = async (invoke: () => unknown): Promise<unknown> => invoke();
