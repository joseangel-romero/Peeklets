import { decode, encodingOf } from '@/lib/files';
import { parse, type Row } from './parse';

export const SEPARATORS = [',', ';', '\t', '|'] as const;
export type Separator = (typeof SEPARATORS)[number];
export const ENCODINGS = ['utf-8', 'windows-1252', 'windows-1250', 'windows-1251', 'macintosh', 'utf-16le', 'utf-16be'] as const;
export type Encoding = (typeof ENCODINGS)[number];

export interface Column {
  /** Position of its cells in every row, whatever its place in the table. */
  id: number;
  name: string;
  on: boolean;
}
/** How a file was read. */
export interface Reading {
  /** `null` for pasted text. */
  encoding: Encoding | null;
  separator: Separator;
  /** Row with the names of the columns, from 1. Zero when there are none. */
  names: number;
  quotes: number[];
  /** The first rows, to choose the one with the names. */
  top: string[];
}
/** A table at one moment. Never modified: each change makes another one that shares what stays the same. */
export interface Sheet {
  columns: Column[];
  rows: Row[];
  /** Cells a row should have. */
  width: number;
  reading: Reading;
}
export type Source = { text: string } | { bytes: Uint8Array };
export interface Options { encoding?: Encoding; separator?: Separator; names?: number }

export const isBlank = (cells: string[]) => cells.every((cell) => !cell.trim());

/** The size that most rows share, and how many do. */
function usual(rows: Row[]) {
  const sizes = new Map<number, number>();
  for (const { cells } of rows) sizes.set(cells.length, (sizes.get(cells.length) ?? 0) + 1);
  let best: [number, number] = [0, 0];
  for (const entry of sizes) if (entry[1] > best[1]) best = entry;
  return { size: best[0], count: best[1] };
}

/** The separator that gives the most even rows. */
export function findSeparator(text: string): Separator {
  let best: Separator = ',';
  let top = 0;
  // Commas go last: on a tie, they are usually decimals or part of a text.
  for (const separator of ['\t', ';', '|', ','] as const) {
    const rows = parse(text, separator, 300).rows.filter(({ cells }) => !isBlank(cells));
    const { size, count } = usual(rows);
    if (size < 2) continue;
    const score = count / rows.length + (rows[0].cells.length === size ? 0.5 : 0);
    if (score > top + 0.001) { top = score; best = separator; }
  }
  return best;
}

/** Banks and shops put a title above the table. Its rows have one or two cells; the names come after them. */
function findNames(rows: Row[]): number {
  const first = rows.slice(0, 300);
  const { size } = usual(first.filter(({ cells }) => !isBlank(cells)));
  const filled = (row: Row) => row.cells.filter((cell) => cell.trim()).length;
  if (size < 3 || filled(first[0]) > 2) return 1;
  const at = first.slice(0, 30).findIndex((row) => filled(row) > 2 && row.cells.length === size);
  return at < 0 ? 1 : at + 1;
}

export function read(source: Source, options: Options = {}): Sheet {
  const encoding = 'text' in source ? null : options.encoding ?? encodingOf(source.bytes);
  let text = 'text' in source ? source.text : decode(source.bytes, encoding!);
  // Excel understands this first line, but it is not data.
  const declared = /^sep=(.)\r?\n/i.exec(text)?.[1] as Separator | undefined;
  if (declared) text = text.slice(text.indexOf('\n') + 1);
  const separator = options.separator ?? (declared && SEPARATORS.includes(declared) ? declared : findSeparator(text));
  const { rows, quotes } = parse(text, separator);
  if (declared) { rows.forEach((row) => row.line++); quotes.forEach((line, i) => (quotes[i] = line + 1)); }
  const names = options.names ?? findNames(rows);
  const head = names ? rows[names - 1]?.cells ?? [] : [];
  const body = rows.slice(names);
  const width = head.length || usual(body.slice(0, 300)).size;
  const most = body.reduce((max, { cells }) => Math.max(max, cells.length), width);
  return {
    columns: Array.from({ length: most }, (_, id) => ({ id, name: head[id] ?? '', on: true })),
    rows: body,
    width,
    reading: { encoding, separator, names, quotes, top: rows.slice(0, 15).map(({ cells }) => cells.filter(Boolean).join(' · ').slice(0, 60)) },
  };
}
