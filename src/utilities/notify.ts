/** Calls a user-supplied handler without letting its failure affect the decorated method. */
export function notify<Args extends unknown[]>(handler: (...args: Args) => void, ...args: Args): void {
  try {
    handler(...args);
  } catch (error) {
    console.error('performance-decorators: a handler threw', error);
  }
}
