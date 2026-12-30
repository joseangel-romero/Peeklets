import { textOf, type Json } from './parse';
import { isPlain, joinPath, write } from './write';

export interface List { path: string; items: Json[] }
/** Beyond this, the table is mostly empty cells and no spreadsheet opens it. */
const MAX_CELLS = 5_000_000;

/** Lists that can become a table, the longest first. Looks inside objects, but not inside other lists. */
export function findLists(root: Json): List[] {
  const out: List[] = [];
  const visit = (value: Json, path: string) => {
    if (value.kind === 'array') { if (value.items.length) out.push({ path, items: value.items }); }
    else if (value.kind === 'object') value.items.forEach((item, i) => visit(item, joinPath(path, textOf(value.keys[i]))));
  };
  visit(root, '');
  // A single object is a table with one row.
  if (!out.length && root.kind === 'object' && root.items.length) return [{ path: '', items: [root] }];
  return out.sort((a, b) => b.items.length - a.items.length);
}

export interface Table { columns: string[]; rows: string[][] }

/** One row for each item and one column for each value inside it. Returns `null` when it would be too large. */
export function toTable(items: Json[]): Table | null {
  const columns = new Map<string, number>();
  const sparse = items.map((item) => {
    const row = new Map<number, string>();
    const visit = (value: Json, path: string) => {
      if (value.kind === 'object' && value.items.length) {
        value.items.forEach((inner, i) => visit(inner, joinPath(path, textOf(value.keys[i]))));
        return;
      }
      if (value.kind === 'array' && !path && value.items.length) {
        value.items.forEach((inner, i) => visit(inner, joinPath('', i)));
        return;
      }
      const name = path || 'value';
      let column = columns.get(name);
      if (column === undefined) columns.set(name, column = columns.size);
      row.set(column, value.kind === 'null' ? '' : value.kind === 'string' ? textOf(value.raw) : isPlain(value) ? value.raw : write(value, ''));
    };
    visit(item, '');
    return row;
  });
  if (columns.size * items.length > MAX_CELLS) return null;
  return { columns: [...columns.keys()], rows: sparse.map((row) => Array.from(columns.values(), (i) => row.get(i) ?? '')) };
}

const NUMBER = /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/;
/** Spreadsheets run a cell that starts like a formula. An apostrophe stops them. */
export const isFormula = (cell: string) => /^[=+\-@\t\r]/.test(cell) && !NUMBER.test(cell);

export function toCsv({ columns, rows }: Table, separator: string): string {
  const cell = (text: string) => {
    const safe = isFormula(text) ? `'${text}` : text;
    return safe.includes(separator) || /["\r\n]|^\s|\s$/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  return [columns, ...rows].map((row) => row.map(cell).join(separator)).join('\r\n') + '\r\n';
}
