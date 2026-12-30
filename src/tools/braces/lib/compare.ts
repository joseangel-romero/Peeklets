import { Interner, matchSequences } from '@/lib/sequence';
import { plainNumber, textOf, type Json } from './parse';
import { isPlain, joinPath, sorted, write } from './write';

export interface Change {
  type: 'added' | 'removed' | 'changed';
  path: string;
  before?: string;
  after?: string;
}

/** The same text for values that mean the same, whatever their key order, spaces or escapes. */
function essence(value: Json, known: Map<Json, string>): string {
  const found = known.get(value);
  if (found !== undefined) return found;
  let text: string;
  if (value.kind === 'number') text = plainNumber(value.raw);
  else if (value.kind === 'string') text = JSON.stringify(textOf(value.raw));
  else if (isPlain(value)) text = value.raw;
  else if (value.kind === 'array') text = `[${value.items.map((item) => essence(item, known)).join()}]`;
  else text = `{${lastOnes(value).map(([key, item]) => `${JSON.stringify(key)}:${essence(item, known)}`).join()}}`;
  if (!isPlain(value)) known.set(value, text);
  return text;
}
/** Keys in order. Of a repeated key only the last counts, as in most programs. */
function lastOnes(value: Extract<Json, { kind: 'object' }>): [string, Json][] {
  return [...new Map(sorted(value).map((i) => [textOf(value.keys[i]), value.items[i]] as const))];
}

const PREVIEW = 300;
const brief = (value: Json) => { const text = write(value, ''); return text.length > PREVIEW ? `${text.slice(0, PREVIEW)}…` : text; };

/** The differences between two values. The order of keys does not matter; that of lists does. */
export function compare(a: Json, b: Json): Change[] {
  const out: Change[] = [];
  const known = new Map<Json, string>();
  const visit = (x: Json, y: Json, path: string) => {
    if (essence(x, known) === essence(y, known)) return;
    if (x.kind === 'object' && y.kind === 'object') {
      const [left, right] = [new Map(lastOnes(x)), new Map(lastOnes(y))];
      // In the order of the first document, and then what is new.
      for (const key of new Set([...x.keys, ...y.keys].map(textOf))) {
        const [before, after] = [left.get(key), right.get(key)];
        const here = joinPath(path, key);
        if (before && after) visit(before, after, here);
        else if (before) out.push({ type: 'removed', path: here, before: brief(before) });
        else out.push({ type: 'added', path: here, after: brief(after!) });
      }
    } else if (x.kind === 'array' && y.kind === 'array') {
      const ids = new Interner();
      const [left, right] = [x, y].map((list) => list.items.map((item) => ids.id(essence(item, known))));
      let [i, j] = [0, 0];
      for (const [m, n] of [...matchSequences(left, right), [left.length, right.length]]) {
        // Between two equal items, those that take the same place are the same one with changes.
        for (; i < m && j < n; i++, j++) visit(x.items[i], y.items[j], joinPath(path, j));
        for (; i < m; i++) out.push({ type: 'removed', path: joinPath(path, i), before: brief(x.items[i]) });
        for (; j < n; j++) out.push({ type: 'added', path: joinPath(path, j), after: brief(y.items[j]) });
        i = m + 1; j = n + 1;
      }
    } else out.push({ type: 'changed', path, before: brief(x), after: brief(y) });
  };
  visit(a, b, '');
  return out;
}
