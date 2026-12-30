/** Times of a place on a given date. Offsets are always asked for the exact moment, since clocks change. */

export const MINUTE = 60_000;
export const STEP = 30 * MINUTE;
const DAY = 1440 * MINUTE;

const formats = new Map<string, Intl.DateTimeFormat>();
function format(zone: string) {
  let found = formats.get(zone);
  if (!found) formats.set(zone, found = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  return found;
}

/** Offsets already asked for, by zone and quarter of an hour: they never change within one. */
const known = new Map<string, number>();

/** Minutes ahead of UTC in a zone at a moment. */
export function offset(zone: string, at: number): number {
  const key = `${zone} ${Math.floor(at / (15 * MINUTE))}`;
  let found = known.get(key);
  if (found === undefined) {
    if (known.size > 20_000) known.clear();
    known.set(key, found = readOffset(zone, at));
  }
  return found;
}
function readOffset(zone: string, at: number): number {
  const p = Object.fromEntries(format(zone).formatToParts(at).map(({ type, value }) => [type, +value]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(at / 1000) * 1000) / MINUTE);
}

export interface Wall { date: string; weekday: number; minutes: number }
/** What the calendar and the clock on the wall show. */
export function wall(zone: string, at: number): Wall {
  const local = new Date(at + offset(zone, at) * MINUTE);
  return { date: local.toISOString().slice(0, 10), weekday: local.getUTCDay(), minutes: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

/** The moment when the clocks of a zone show a time. A time that they skip moves forward; one that they repeat is the first. */
export function moment(zone: string, date: string, minutes: number): number {
  const target = Date.parse(`${date}T00:00Z`) + minutes * MINUTE;
  const [before, after] = [offset(zone, target - DAY), offset(zone, target + DAY)];
  const early = target - Math.max(before, after) * MINUTE;
  const late = target - Math.min(before, after) * MINUTE;
  if (offset(zone, early) * MINUTE + early === target) return early;
  if (offset(zone, late) * MINUTE + late === target) return late;
  return target - before * MINUTE;
}

export const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00Z`) + days * DAY).toISOString().slice(0, 10);
export const isDate = (text: string) => /^(19|20|21)\d\d-\d\d-\d\d$/.test(text) && !Number.isNaN(Date.parse(`${text}T00:00Z`)) && addDays(text, 0) === text;

/** Beginning and end of a day in a zone. It lasts 23 or 25 hours when clocks change. */
export const dayOf = (zone: string, date: string): [number, number] => [moment(zone, date, 0), moment(zone, addDays(date, 1), 0)];

/** Every half hour of a day. */
export function slots(zone: string, date: string): number[] {
  const [start, end] = dayOf(zone, date);
  return Array.from({ length: Math.ceil((end - start) / STEP) }, (_, i) => start + i * STEP);
}

export interface Stretch { from: number; to: number; minutes: number; weekday: number; date: string }
/** A day cut where the clocks of another place strike the hour. */
export function hours(zone: string, start: number, end: number): Stretch[] {
  const out: Stretch[] = [];
  for (let at = start; at < end;) {
    const now = wall(zone, at);
    // Never further than a clock change, which always happens at a quarter past, half past or on the hour.
    let to = at + 15 * MINUTE;
    while (to < end && wall(zone, to).minutes % 60 !== 0 && Math.floor(wall(zone, to).minutes / 60) === Math.floor(now.minutes / 60)) to += 15 * MINUTE;
    to = Math.min(to, end);
    out.push({ from: at, to, ...now });
    at = to;
  }
  return out;
}
