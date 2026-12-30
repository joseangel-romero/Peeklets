import { textOf, type Json, type Plain } from './parse';

export const isPlain = (value: Json): value is Plain => 'raw' in value;

/** The items of an object or list, with their keys in order when asked. */
export function sorted(value: Extract<Json, { kind: 'object' }>): number[] {
  const names = value.keys.map(textOf);
  // By code, as most programs do, so the result is the same in every language.
  return names.map((_, i) => i).sort((a, b) => (names[a] < names[b] ? -1 : names[a] > names[b] ? 1 : a - b));
}

/** Writes JSON again. Without an indent, everything goes in one line. */
export function write(root: Json, indent: string, sort = false): string {
  const out: string[] = [];
  const visit = (value: Json, margin: string) => {
    if (isPlain(value)) { out.push(value.raw); return; }
    const [open, close] = value.kind === 'object' ? '{}' : '[]';
    if (!value.items.length) { out.push(open + close); return; }
    const inner = indent && margin + indent;
    const order = sort && value.kind === 'object' ? sorted(value) : null;
    for (let n = 0; n < value.items.length; n++) {
      const i = order ? order[n] : n;
      out.push(n ? ',' : open, inner);
      if (value.kind === 'object') out.push(value.keys[i], indent ? ': ' : ':');
      visit(value.items[i], inner);
    }
    out.push(margin, close);
  };
  visit(root, indent && '\n');
  return out.join('');
}

/** How a program would reach a value: `users[2].name`. */
export const joinPath = (path: string, step: string | number) => (
  typeof step === 'number' ? `${path}[${step}]`
    : /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(step) ? (path ? `${path}.${step}` : step)
      : `${path}[${JSON.stringify(step)}]`);

export interface Token { text: string; type: 'key' | 'string' | 'number' | 'word' | '' }
/** Pieces of a line of JSON, to colour them. */
export function paint(line: string): Token[] {
  const out: Token[] = [];
  let last = 0;
  for (const match of line.matchAll(/("(?:[^"\\]|\\.)*")(\s*:)?|-?\d[\d.eE+-]*|\b(?:true|false|null)\b/g)) {
    if (match.index > last) out.push({ text: line.slice(last, match.index), type: '' });
    const [text, string, colon] = match;
    out.push({ text: string ?? text, type: string ? (colon ? 'key' : 'string') : /^[tfn]/.test(text) ? 'word' : 'number' });
    if (colon) out.push({ text: colon, type: '' });
    last = match.index + text.length;
  }
  if (last < line.length) out.push({ text: line.slice(last), type: '' });
  return out;
}
