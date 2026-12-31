import { MocefError } from "./types";

/** Strict JSON parser with duplicate-key, depth and trailing-data rejection. */
export function parseJsonStrict(
  raw: string,
  maxDepth = 32,
  options: { safeObjectKeys?: boolean } = {},
): unknown {
  let index = 0;
  const text = raw;
  const fail = (message: string): never => {
    throw new MocefError("mocef_json_invalid", message, `$@${index}`);
  };
  const skip = () => {
    while (index < text.length && /\s/.test(text[index])) index += 1;
  };
  const stringValue = (): string => {
    if (text[index] !== '"') fail("Expected a string");
    const start = index;
    index += 1;
    let escaped = false;
    while (index < text.length) {
      const char = text[index];
      if (escaped) { escaped = false; index += 1; continue; }
      if (char === "\\") { escaped = true; index += 1; continue; }
      if (char === '"') {
        index += 1;
        try { return JSON.parse(text.slice(start, index)) as string; }
        catch { fail("Invalid string escape"); }
      }
      if (char.charCodeAt(0) < 0x20) fail("Control character in string");
      index += 1;
    }
    return fail("Unterminated string");
  };
  const value = (depth: number): unknown => {
    if (depth > maxDepth) fail("JSON nesting limit exceeded");
    skip();
    const char = text[index];
    if (char === "{") {
      index += 1;
      const out: Record<string, unknown> = {};
      const keys = new Set<string>();
      skip();
      if (text[index] === "}") { index += 1; return out; }
      while (true) {
        skip();
        const key = stringValue();
        if (keys.has(key)) fail(`Duplicate JSON key: ${key}`);
        keys.add(key);
        skip();
        if (text[index] !== ":") fail("Expected ':'");
        index += 1;
        const parsedValue = value(depth + 1);
        if (options.safeObjectKeys) {
          // JSON's "__proto__" is data, not an instruction to change the
          // prototype of this parser-created object. Opt-in is used only by
          // the HR-MOCEF local-file boundary; default callers keep the
          // existing behavior until separately authorized.
          Object.defineProperty(out, key, {
            configurable: true,
            enumerable: true,
            writable: true,
            value: parsedValue,
          });
        } else {
          out[key] = parsedValue;
        }
        skip();
        if (text[index] === "}") { index += 1; return out; }
        if (text[index] !== ",") fail("Expected ',' or '}'");
        index += 1;
      }
    }
    if (char === "[") {
      index += 1;
      const out: unknown[] = [];
      skip();
      if (text[index] === "]") { index += 1; return out; }
      while (true) {
        out.push(value(depth + 1));
        skip();
        if (text[index] === "]") { index += 1; return out; }
        if (text[index] !== ",") fail("Expected ',' or ']'");
        index += 1;
      }
    }
    if (char === '"') return stringValue();
    if (char === "t" && text.slice(index, index + 4) === "true") { index += 4; return true; }
    if (char === "f" && text.slice(index, index + 5) === "false") { index += 5; return false; }
    if (char === "n" && text.slice(index, index + 4) === "null") { index += 4; return null; }
    const number = text.slice(index).match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/);
    if (!number) return fail("Expected a JSON value");
    index += number[0].length;
    const parsed = Number(number[0]);
    if (!Number.isFinite(parsed)) fail("Invalid number");
    return parsed;
  };
  const result = value(0);
  skip();
  if (index !== text.length) fail("Unexpected trailing data");
  return result;
}
