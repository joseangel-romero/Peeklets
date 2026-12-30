import { writeCsv } from '@/lib/csv';
import { isLost, repairAccents } from './accents';
import { convertDate, studyDates, type DateColumn, type Order, type Target } from './dates';
import type { Row } from './parse';
import type { Column, Sheet } from './read';

/** Cells to change, and the rows they are in. */
export interface Cells { rows: number[]; count: number; example: string }
export interface Study {
  empty: number[];
  /** Columns without a single value. */
  blank: number[];
  spaces: Cells;
  accents: Cells;
  lost: Cells;
  uneven: number[];
  dates: DateColumn[];
}

export const shown = (sheet: Sheet) => sheet.columns.filter(({ on }) => on);

/** Accents go first: some broken ones end in a character that counts as a space. */
export function trimCell(cell: string): string {
  const trimmed = cell.trim();
  return trimmed.length === cell.length || repairAccents(cell) !== cell ? cell : trimmed;
}

/** Looks for problems in the columns that are shown. */
export function study({ columns, rows, width }: Sheet): Study {
  const ids = columns.filter(({ on }) => on).map(({ id }) => id);
  const cells = (): Cells => ({ rows: [], count: 0, example: '' });
  const out: Study = { empty: [], blank: [], spaces: cells(), accents: cells(), lost: cells(), uneven: [], dates: [] };
  const used = new Set<number>();
  const add = (to: Cells, row: number, cell: string) => {
    if (row >= 0 && to.rows.at(-1) !== row) to.rows.push(row);
    to.count++;
    to.example ||= cell;
  };
  const look = (cell: string, row: number) => {
    // Reading every character twice is slow, and most cells are plain.
    let special = false;
    for (let i = 0; i < cell.length; i++) if (cell.charCodeAt(i) > 127) { special = true; break; }
    if (special && isLost(cell)) add(out.lost, row, cell);
    else if (special && repairAccents(cell) !== cell) { add(out.accents, row, cell); return; }
    if (cell.trim().length !== cell.length) add(out.spaces, row, cell);
  };
  for (const { on, name } of columns) if (on && name) look(name, -1);
  rows.forEach((row, index) => {
    let filled = false;
    for (const id of ids) {
      const cell = row.cells[id];
      if (!cell) continue;
      if (cell.trim()) { filled = true; used.add(id); }
    }
    if (!filled) { out.empty.push(index); return; }
    for (const id of ids) if (row.cells[id]) look(row.cells[id], index);
    if (row.cells.length !== width) out.uneven.push(index);
  });
  if (rows.length > out.empty.length) {
    out.blank = ids.filter((id) => !used.has(id));
    for (const id of ids) {
      const dates = used.has(id) ? studyDates(id, (function* () { for (const row of rows) yield row.cells[id] ?? ''; })()) : null;
      if (dates) out.dates.push(dates);
    }
  }
  return out;
}

export interface Repeated {
  /** Repeated rows, each group together and starting with the one that stays. */
  rows: number[];
  extra: Set<number>;
}
/** Finds rows with the same cells, or with the same value in one column. Empty values are not compared. */
export function findRepeated(sheet: Sheet, by: number | null): Repeated {
  const ids = by === null ? shown(sheet).map(({ id }) => id) : [by];
  const first = new Map<string, number>();
  const groups = new Map<number, number[]>();
  sheet.rows.forEach(({ cells }, index) => {
    const key = by === null ? JSON.stringify(ids.map((id) => cells[id] ?? '')) : (cells[by] ?? '');
    if (by === null ? ids.every((id) => !cells[id]?.trim()) : !key.trim()) return;
    const start = first.get(key);
    if (start === undefined) first.set(key, index);
    else if (groups.has(start)) groups.get(start)!.push(index);
    else groups.set(start, [index]);
  });
  const rows: number[] = [];
  const extra = new Set<number>();
  for (const [start, others] of [...groups].sort(([a], [b]) => a - b)) {
    rows.push(start);
    for (const index of others) { rows.push(index); extra.add(index); }
  }
  return { rows, extra };
}

export function removeRows(sheet: Sheet, remove: Iterable<number>): Sheet {
  const gone = new Set(remove);
  return { ...sheet, rows: sheet.rows.filter((_, index) => !gone.has(index)) };
}

/** Changes the cells of the columns that are shown, and their names if asked. */
export function mapCells(sheet: Sheet, change: (cell: string) => string, { only, names = false }: { only?: number; names?: boolean } = {}): Sheet {
  const ids = only === undefined ? shown(sheet).map(({ id }) => id) : [only];
  const rows = sheet.rows.map((row): Row => {
    let cells = row.cells;
    for (const id of ids) {
      if (!row.cells[id]) continue;
      const next = change(row.cells[id]);
      if (next === row.cells[id]) continue;
      if (cells === row.cells) cells = [...cells];
      cells[id] = next;
    }
    return cells === row.cells ? row : { ...row, cells };
  });
  return { ...sheet, rows, columns: names ? sheet.columns.map((column) => (column.on ? { ...column, name: change(column.name) } : column)) : sheet.columns };
}

export const unifyDates = (sheet: Sheet, id: number, order: Order | null, target: Target) =>
  mapCells(sheet, (cell) => convertDate(cell, order, target) ?? cell, { only: id });

export const hideColumns = (sheet: Sheet, ids: number[]): Sheet => ({ ...sheet, columns: sheet.columns.map((column) => (ids.includes(column.id) ? { ...column, on: false } : column)) });

export function moveColumn(columns: Column[], id: number, by: -1 | 1): Column[] {
  const from = columns.findIndex((column) => column.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= columns.length) return columns;
  const out = [...columns];
  [out[from], out[to]] = [out[to], out[from]];
  return out;
}

/** Spreadsheets run a cell that starts like this. Phone numbers and amounts, such as +34 600, are harmless. */
export const isFormula = (cell: string) => /^[=@\t\r]/.test(cell) || /^[+-](?=.*[^\d\s.,()/+-])/s.test(cell);

export function countFormulas(sheet: Sheet): number {
  const ids = shown(sheet).map(({ id }) => id);
  let count = 0;
  for (const { cells } of sheet.rows) for (const id of ids) if (cells[id] && isFormula(cells[id])) count++;
  return count;
}

/** The finished file. Without names for the columns, it starts with the data. */
export function toCsv(sheet: Sheet, { separator, mark, protect }: { separator: string; mark: boolean; protect: boolean }): string {
  const columns = shown(sheet);
  function* rows() {
    if (columns.some(({ name }) => name)) yield columns.map(({ name }) => name);
    for (const { cells } of sheet.rows) yield columns.map(({ id }) => cells[id] ?? '');
  }
  // Without the mark at the start, Excel breaks the accents.
  return (mark ? '\ufeff' : '') + writeCsv(rows(), separator, protect ? isFormula : () => false);
}
