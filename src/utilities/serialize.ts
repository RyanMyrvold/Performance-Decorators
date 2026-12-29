import { perObject } from './perObject.js';

let nextId = 0;
const idOf = perObject(() => nextId++);

const serializeReference = (target: WeakKey): string => `@${idOf(target)}`;

// Prefixing the length keeps string contents from being mistaken for syntax, and is faster than escaping.
const serializeString = (value: string): string => `"${value.length}:${value}`;

function isPlainObject(value: object): value is Record<string, unknown> {
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function serializeObject(value: object, ancestors: object[]): string {
  if (value instanceof Date) return `Date(${value.getTime()})`;
  if (ancestors.includes(value)) return serializeReference(value);

  let contents = '';
  ancestors.push(value);
  if (Array.isArray(value)) {
    for (const item of value) contents += `${serializeValue(item, ancestors)},`;
    contents = `[${contents}]`;
  } else if (isPlainObject(value)) {
    for (const key of Object.keys(value)) {
      contents += `${serializeString(key)}=${serializeValue(value[key], ancestors)},`;
    }
    contents = `{${contents}}`;
  } else {
    contents = serializeReference(value);
  }
  ancestors.pop();
  return contents;
}

function serializeValue(value: unknown, ancestors: object[]): string {
  switch (typeof value) {
    case 'string':
      return serializeString(value);
    case 'bigint':
      return `${value}n`;
    case 'function':
      return serializeReference(value);
    case 'symbol':
      // Registered symbols cannot be weakly held, but their key already identifies them.
      return Symbol.keyFor(value) === undefined ? serializeReference(value) : String(value);
    case 'object':
      return value === null ? 'null' : serializeObject(value, ancestors);
    default:
      return String(value);
  }
}

/**
 * Builds a string that is equal only for equivalent values.
 * Primitives, dates, arrays and plain objects compare by value; everything else compares by reference.
 */
export const serialize = (value: unknown): string => serializeValue(value, []);
