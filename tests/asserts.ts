/**
 * A deliberately small assertion helper so the suite needs no remote imports.
 */

export class AssertionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AssertionError";
  }
}

function deepEqual(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (left === null || right === null || left === undefined || right === undefined) return false;
  if (typeof left !== typeof right) return false;
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right)) return false;
    if (left.length !== right.length) return false;
    return left.every((item, index) => deepEqual(item, right[index]));
  }
  if (typeof left === "object" && typeof right === "object") {
    const leftKeys = Object.keys(left as Record<string, unknown>).sort();
    const rightKeys = Object.keys(right as Record<string, unknown>).sort();
    if (!deepEqual(leftKeys, rightKeys)) return false;
    return leftKeys.every((key) =>
      deepEqual(
        (left as Record<string, unknown>)[key],
        (right as Record<string, unknown>)[key],
      )
    );
  }
  return false;
}

export function assert(condition: unknown, message = "assertion failed"): asserts condition {
  if (!condition) throw new AssertionError(message);
}

export function assertEquals(actual: unknown, expected: unknown, message = "values differ"): void {
  if (!deepEqual(actual, expected)) {
    throw new AssertionError(
      `${message}\n  expected: ${JSON.stringify(expected)}\n  received: ${JSON.stringify(actual)}`,
    );
  }
}

export function assertIncludes(haystack: string, needle: string, message = "missing text"): void {
  if (!haystack.includes(needle)) {
    throw new AssertionError(`${message}: ${JSON.stringify(needle)} not found in output`);
  }
}

export function assertExcludes(haystack: string, needle: string, message = "unexpected text"): void {
  if (haystack.includes(needle)) {
    throw new AssertionError(`${message}: ${JSON.stringify(needle)} was present in output`);
  }
}

export function assertMatch(value: string, pattern: RegExp, message = "value did not match"): void {
  if (!pattern.test(value)) {
    throw new AssertionError(`${message}: ${JSON.stringify(value)} !~ ${pattern}`);
  }
}
