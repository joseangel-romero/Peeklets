export type Order = 'dmy' | 'mdy';
export const TARGETS = ['ymd', 'dmy', 'mdy'] as const;
export type Target = (typeof TARGETS)[number];

interface Found {
  year: number;
  /** Either month and day, or two numbers that may be either. */
  a: number; b: number;
  kind: 'known' | 'dayFirst' | 'monthFirst' | 'either';
  /** The way it is written, to count how many there are. */
  shape: string;
  short: boolean;
  time: string;
}

const MONTHS = new Map<string, number>();
[
  ['january', 'enero', 'janvier', 'jan', 'ene', 'janv'], ['february', 'febrero', 'février', 'feb', 'févr', 'fév'], ['march', 'marzo', 'mars', 'mar'],
  ['april', 'abril', 'avril', 'apr', 'abr', 'avr'], ['may', 'mayo', 'mai'], ['june', 'junio', 'juin', 'jun'], ['july', 'julio', 'juillet', 'jul', 'juil'],
  ['august', 'agosto', 'août', 'aug', 'ago'], ['september', 'septiembre', 'setiembre', 'septembre', 'sep', 'sept', 'set'],
  ['october', 'octubre', 'octobre', 'oct'], ['november', 'noviembre', 'novembre', 'nov'], ['december', 'diciembre', 'décembre', 'dec', 'dic', 'déc'],
].forEach((names, i) => { for (const name of names) for (const form of [name, name.normalize('NFD').replace(/\p{M}/gu, '')]) MONTHS.set(form, i + 1); });

const TIME = String.raw`(?:(?:T|,?\s+)(\d{1,2}:\d{2}(?::\d{2}(?:[.,]\d+)?)?(?:\s*[ap]\.?m\.?)?(?:\s*(?:Z|[+-]\d{2}:?\d{2}))?))?$`;
const YEAR_FIRST = new RegExp(String.raw`^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})${TIME}`, 'i');
const NUMBERS = new RegExp(String.raw`^(\d{1,2})([-/. ])(\d{1,2})\2(\d{4}|\d{2})${TIME}`, 'i');
const DAY_NAME = new RegExp(String.raw`^(\d{1,2})(?:er|st|nd|rd|th|º)?[\s.-]+(?:de\s+)?(\p{L}+)\.?[\s,.-]+(?:de[l]?\s+)?(\d{4}|\d{2})${TIME}`, 'iu');
const NAME_DAY = new RegExp(String.raw`^(\p{L}+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})${TIME}`, 'iu');

/** Two digits are taken as a year from the last eighty or the next twenty. */
const LAST = new Date().getFullYear() + 20;
function fullYear(text: string) {
  if (text.length === 4) return Number(text);
  const year = Math.floor(LAST / 100) * 100 + Number(text);
  return year > LAST ? year - 100 : year;
}
const exists = (year: number, month: number, day: number) => month >= 1 && month <= 12 && day >= 1 && day <= new Date(Date.UTC(year, month, 0)).getUTCDate();

/** Recognises a date, or returns `null`. Never decides whether 03/04 is March or April. */
export function findDate(cell: string): Found | null {
  const text = cell.trim();
  if (text.length < 6 || text.length > 45 || !/\d/.test(text)) return null;
  let m = YEAR_FIRST.exec(text);
  if (m) {
    const [year, month, day] = [Number(m[1]), Number(m[3]), Number(m[4])];
    return exists(year, month, day) ? { year, a: month, b: day, kind: 'known', shape: `year${m[2]}`, short: false, time: m[5] ?? '' } : null;
  }
  m = NUMBERS.exec(text);
  if (m) {
    const [a, b, year] = [Number(m[1]), Number(m[3]), fullYear(m[4])];
    const [dayFirst, monthFirst] = [exists(year, b, a), exists(year, a, b)];
    if (!dayFirst && !monthFirst) return null;
    const kind = a === b ? 'known' : dayFirst && monthFirst ? 'either' : dayFirst ? 'dayFirst' : 'monthFirst';
    return { year, a, b, kind, shape: `${m[2]}${m[4].length}`, short: m[4].length === 2, time: m[5] ?? '' };
  }
  const named = DAY_NAME.exec(text);
  const [, day, name, yearText, time] = named ?? (NAME_DAY.exec(text) ?? []).map((part, i, all) => (i === 1 ? all[2] : i === 2 ? all[1] : part));
  const month = MONTHS.get((name ?? '').toLowerCase());
  if (!month) return null;
  const year = fullYear(yearText);
  return exists(year, month, Number(day)) ? { year, a: month, b: Number(day), kind: 'known', shape: 'name', short: yearText.length === 2, time: time ?? '' } : null;
}

const two = (n: number) => String(n).padStart(2, '0');

/** Writes a date in another way. Returns `null` when it is not a date, or `order` is needed and missing. */
export function convertDate(cell: string, order: Order | null, target: Target): string | null {
  const found = findDate(cell);
  if (!found || (found.kind === 'either' && !order)) return null;
  const { year, a, b, kind, time } = found;
  const dayFirst = kind === 'dayFirst' || (kind === 'either' && order === 'dmy');
  const [month, day] = dayFirst ? [two(b), two(a)] : [two(a), two(b)];
  const date = target === 'ymd' ? `${String(year).padStart(4, '0')}-${month}-${day}` : target === 'dmy' ? `${day}/${month}/${year}` : `${month}/${day}/${year}`;
  if (!time) return date;
  // The official format, such as 2026-04-03T10:00Z, stays as it is.
  return target === 'ymd' && /^\d{4}-\d\d-\d\dT/.test(cell.trim()) ? cell.trim() : `${date} ${time}`;
}

export interface DateColumn {
  id: number;
  dates: number;
  /** Cells with something else. */
  others: number;
  shapes: number;
  /** Dates that may be read in two ways, with one of them. */
  either: number;
  example: string;
  /** The order that the other dates of the column show, if they agree. */
  hint: Order | null;
  short: boolean;
}

/** Tells whether the cells of a column are dates, and which doubts they leave. */
export function studyDates(id: number, cells: Iterable<string>): DateColumn | null {
  const shapes = new Set<string>();
  let dates = 0, others = 0, either = 0, dayFirst = 0, monthFirst = 0, example = '', short = false;
  for (const cell of cells) {
    if (!cell || !cell.trim()) continue;
    const found = findDate(cell);
    if (!found) {
      // Most columns are something else, and there is no need to read them whole.
      if (++others >= 50 && others > dates) return null;
      continue;
    }
    dates++;
    shapes.add(found.shape);
    short ||= found.short;
    if (found.kind === 'either') { either++; example ||= cell.trim(); }
    if (found.kind === 'dayFirst') dayFirst++;
    if (found.kind === 'monthFirst') monthFirst++;
  }
  if (!dates || dates < others) return null;
  return { id, dates, others, shapes: shapes.size, either, example, hint: dayFirst && !monthFirst ? 'dmy' : monthFirst && !dayFirst ? 'mdy' : null, short };
}
