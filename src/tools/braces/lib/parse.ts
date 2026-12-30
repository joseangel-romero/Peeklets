/**
 * Reads JSON without changing it. `JSON.parse` rounds long numbers, forgets repeated keys
 * and explains errors differently in each browser, so numbers and texts are kept as written.
 */

export type Json =
  | { kind: 'object'; keys: string[]; items: Json[] }
  | { kind: 'array'; items: Json[] }
  | { kind: 'string' | 'number' | 'boolean' | 'null'; raw: string };
export type Plain = Extract<Json, { raw: string }>;

export type Problem =
  | 'value' | 'end' | 'extra' | 'trailingComma' | 'extraComma' | 'missingComma' | 'missingColon' | 'missingValue' | 'key'
  | 'singleQuotes' | 'curlyQuotes' | 'unquotedKey' | 'unquotedText' | 'comment' | 'python' | 'notJson'
  | 'openText' | 'lineBreak' | 'control' | 'escape' | 'number' | 'mismatch' | 'unclosed' | 'lines' | 'tooDeep';

export class JsonError extends Error {
  /** `open` is where the bracket that the problem is about was opened. */
  constructor(public problem: Problem, public at: number, public found = '', public open = -1) { super(problem); }
}

export interface Notes {
  /** Keys that appear more than once in the same object. */
  repeated: string[];
  /** Numbers that most programs would round. */
  rounded: string[];
  nodes: number;
}
export interface Parsed { root: Json; notes: Notes }

/** Far more than any real file, and little enough for the rest of the tool to follow. */
const MAX_DEPTH = 500;
const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const WORD = /[\p{L}\p{N}_$+.-]+/uy;
const SPACE = /[ \t\r\n]*/y;
const CURLY = '“”„‟«»‘’';

/** The text between the quotes, with its escapes resolved. */
export const textOf = (raw: string): string => (raw.includes('\\') ? JSON.parse(raw) as string : raw.slice(1, -1));

export function parse(source: string): Parsed {
  let at = source.charCodeAt(0) === 0xfeff ? 1 : 0;
  const notes: Notes = { repeated: [], rounded: [], nodes: 0 };

  const space = () => { SPACE.lastIndex = at; SPACE.test(source); at = SPACE.lastIndex; };
  const word = () => { WORD.lastIndex = at; return WORD.exec(source)?.[0] ?? ''; };
  const shown = () => word() || String.fromCodePoint(source.codePointAt(at) ?? 32);

  /** Explains why there is no value, or no key, at this point. */
  function complain(expected: 'value' | 'key', open = -1): never {
    const char = source[at];
    if (char === undefined) throw open < 0 ? new JsonError('end', at) : new JsonError('unclosed', at, source[open], open);
    if (char === "'") throw new JsonError('singleQuotes', at);
    if (CURLY.includes(char)) throw new JsonError('curlyQuotes', at, char);
    if (char === '#' || (char === '/' && '/*'.includes(source[at + 1] || ' '))) throw new JsonError('comment', at);
    if (char === ',') throw new JsonError('extraComma', at);
    const name = word();
    if (expected === 'key') throw new JsonError(name ? 'unquotedKey' : 'key', at, name || shown());
    if (/^(True|False|None)$/.test(name)) throw new JsonError('python', at, name);
    if (/^([+-]?(NaN|Infinity)|undefined)$/.test(name)) throw new JsonError('notJson', at, name);
    if (/^[+-]?\.?\d/.test(name)) throw new JsonError('number', at, name);
    throw new JsonError(/^\p{L}/u.test(name) ? 'unquotedText' : 'value', at, name || shown());
  }

  function readText(): string {
    const start = at++;
    for (;; at++) {
      const code = source.charCodeAt(at);
      if (code === 34) return source.slice(start, ++at);
      if (Number.isNaN(code)) throw new JsonError('openText', start);
      if (code === 92) {
        const next = source[++at];
        if (next === 'u' && !/^[\da-fA-F]{4}$/.test(source.slice(at + 1, at + 5))) throw new JsonError('escape', at - 1, source.slice(at - 1, at + 5).split(/["\s]/)[0]);
        if (next === undefined) throw new JsonError('openText', start);
        if (!'"\\/bfnrtu'.includes(next)) throw new JsonError('escape', at - 1, `\\${next}`);
      } else if (code < 32) {
        if (code !== 10 && code !== 13) throw new JsonError('control', at, code === 9 ? 'Tab' : `U+${code.toString(16).toUpperCase().padStart(4, '0')}`);
        // A line that ends without its quote: the mistake is where the text begins.
        const line = source.slice(at).match(/^\r?\n[^"\n]*("?)\s*([,:}\]]?)/);
        throw new JsonError(line?.[1] && line[2] ? 'lineBreak' : 'openText', line?.[1] && line[2] ? at : start);
      }
    }
  }

  function readValue(depth: number, open: number): Json {
    notes.nodes++;
    const char = source[at];
    if (char === '{' || char === '[') {
      if (depth >= MAX_DEPTH) throw new JsonError('tooDeep', at, String(MAX_DEPTH));
      return char === '{' ? readObject(depth) : readArray(depth);
    }
    if (char === '"') return { kind: 'string', raw: readText() };
    NUMBER.lastIndex = at;
    const number = NUMBER.exec(source)?.[0];
    if (number) {
      const all = word();
      if (all !== number) throw new JsonError(/^-?\d+[\d.eE+-]*$/.test(all) || /^-?0[xX]/.test(all) ? 'number' : 'unquotedText', at, all);
      at += number.length;
      // Up to 15 digits always fit.
      if (number.length > 15 && plainNumber(String(Number(number))) !== plainNumber(number)) notes.rounded.push(number);
      return { kind: 'number', raw: number };
    }
    const name = word();
    if (name === 'true' || name === 'false' || name === 'null') {
      at += name.length;
      return { kind: name === 'null' ? 'null' : 'boolean', raw: name };
    }
    return complain('value', open);
  }

  /** What follows an item: a comma, the end, or a mistake. Returns whether there are more. */
  function next(open: number, close: '}' | ']'): boolean {
    space();
    const char = source[at];
    if (char === close) { at++; return false; }
    if (char === ',') {
      const comma = at++;
      space();
      if (source[at] === close) throw new JsonError('trailingComma', comma, close);
      return true;
    }
    if (char === undefined) throw new JsonError('unclosed', at, source[open], open);
    if (char === '}' || char === ']') throw new JsonError('mismatch', at, char, open);
    if (char === '#' || char === '/') complain('value', open);
    throw new JsonError('missingComma', at, shown());
  }

  function readObject(depth: number): Json {
    const open = at++;
    const keys: string[] = [];
    const items: Json[] = [];
    const seen = new Set<string>();
    space();
    if (source[at] === '}') { at++; return { kind: 'object', keys, items }; }
    do {
      if (source[at] === ']') throw new JsonError('mismatch', at, ']', open);
      if (source[at] !== '"') complain('key', open);
      const key = readText();
      const name = textOf(key);
      if (seen.has(name)) notes.repeated.push(name);
      seen.add(name);
      space();
      if (source[at] !== ':') throw source[at] === undefined ? new JsonError('unclosed', at, '{', open) : new JsonError('missingColon', at, name);
      at++;
      space();
      if (source[at] === ',' || source[at] === '}') throw new JsonError('missingValue', at, name);
      keys.push(key);
      items.push(readValue(depth + 1, open));
    } while (next(open, '}'));
    return { kind: 'object', keys, items };
  }

  function readArray(depth: number): Json {
    const open = at++;
    const items: Json[] = [];
    space();
    if (source[at] === ']') { at++; return { kind: 'array', items }; }
    do {
      if (source[at] === '}') throw new JsonError('mismatch', at, '}', open);
      items.push(readValue(depth + 1, open));
    } while (next(open, ']'));
    return { kind: 'array', items };
  }

  space();
  const root = readValue(0, -1);
  space();
  if (at < source.length) {
    if (source[at] === '#' || source[at] === '/') complain('value');
    // One value in each line is another format, used by logs.
    const separate = '{['.includes(source[at]) && /\n\s*$/.test(source.slice(0, at));
    throw new JsonError(separate ? 'lines' : 'extra', at, shown());
  }
  return { root, notes };
}

/** A number without the freedom of its writing: 1.50e1, 15 and 15.0 are the same. */
export function plainNumber(raw: string): string {
  const [, sign, whole, decimals = '', power = '0'] = raw.match(/^(-?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/)!;
  const digits = (whole + decimals).replace(/^0+/, '');
  const short = digits.replace(/0+$/, '');
  if (!short) return '0';
  return `${sign}${short}e${BigInt(power) - BigInt(decimals.length) + BigInt(digits.length - short.length)}`;
}

export interface Place { line: number; column: number }
/** Line and column of a position, counted from 1. */
export function placeOf(source: string, at: number): Place {
  let line = 1;
  let start = 0;
  for (let i = source.indexOf('\n'); i >= 0 && i < at; i = source.indexOf('\n', i + 1)) { line++; start = i + 1; }
  return { line, column: [...source.slice(start, at)].length + 1 };
}

/** The line of a mistake and the ones before it. Very long lines are cut around the mistake. */
export function excerpt(source: string, at: number): { lines: { number: number; text: string }[]; before: string; mark: string; after: string } {
  const { line } = placeOf(source, at);
  const start = source.lastIndexOf('\n', at - 1) + 1;
  const end = source.indexOf('\n', at) < 0 ? source.length : source.indexOf('\n', at);
  const clean = (text: string) => text.replaceAll('\r', '');
  const before = source.slice(Math.max(start, at - 60), at);
  const mark = at < end ? String.fromCodePoint(source.codePointAt(at)!) : '';
  const after = source.slice(at + mark.length, Math.min(end, at + 60));
  const lines: { number: number; text: string }[] = [];
  for (let stop = start - 1, number = line - 1; stop >= 0 && lines.length < 2; number--) {
    const from = source.lastIndexOf('\n', stop - 1) + 1;
    lines.unshift({ number, text: clean(source.slice(stop ? from : 0, Math.min(stop, from + 120))) });
    stop = from - 1;
  }
  return { lines, before: (at - 60 > start ? '…' : '') + clean(before), mark: clean(mark), after: clean(after) + (at + 60 < end ? '…' : '') };
}
