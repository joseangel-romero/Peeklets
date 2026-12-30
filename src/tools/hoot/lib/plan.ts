import type { Place } from './cities';
import { MINUTE, slots, wall, type Wall } from './time';

export type State = 'work' | 'awake' | 'weekend' | 'night';
/** Working hours, in hours of the clock of each place. */
export interface Work { from: number; to: number }
const SLEEP = { from: 22, to: 7 };

/** Days off where they are not Saturday and Sunday. */
const FRIDAY_SATURDAY = 'AF BD BH DZ EG IL IQ JO KW LY OM QA SA SY'.split(' ');
const daysOff = (country = '') => (FRIDAY_SATURDAY.includes(country) ? [5, 6] : country === 'IR' ? [5] : country === 'NP' ? [6] : [0, 6]);

export function stateAt({ weekday, minutes }: Pick<Wall, 'weekday' | 'minutes'>, place: Place, work: Work): State {
  const hour = minutes / 60;
  const inHours = hour >= work.from && hour < work.to;
  if (!inHours && (hour >= SLEEP.from || hour < SLEEP.to)) return 'night';
  if (daysOff(place.country).includes(weekday)) return 'weekend';
  return inHours ? 'work' : 'awake';
}

const WORST: State[] = ['work', 'awake', 'weekend', 'night'];
/** How a meeting falls in a place: as bad as its worst quarter of an hour. */
export function rate(place: Place, start: number, length: number, work: Work): State {
  let worst = 0;
  for (let at = start; at < start + length * MINUTE; at += 15 * MINUTE) worst = Math.max(worst, WORST.indexOf(stateAt(wall(place.zone, at), place, work)));
  return WORST[worst];
}

/** Hours between a meeting and the working day, on the side that is nearer. */
function distance(place: Place, start: number, length: number, work: Work): number {
  const from = wall(place.zone, start).minutes / 60;
  const to = from + length / 60;
  if (from >= work.from && to <= work.to) return 0;
  const early = (work.from - from + 24) % 24;
  const late = (to - work.to + 24) % 24;
  return Math.min(early || 24, late || 24);
}
const PENALTY: Record<State, number> = { work: 0, awake: 0, weekend: 60, night: 150 };

export interface Best { start: number; shared: { from: number; to: number }[] }
/** The most reasonable time of a day, and the stretches when everyone is at work. */
export function best(places: Place[], date: string, length: number, work: Work): Best {
  const shared: Best['shared'] = [];
  let start = 0;
  let lowest = Infinity;
  let previous = false;
  for (const at of slots(places[0].zone, date)) {
    // Squared, so one very bad hour weighs more than several that are slightly bad.
    const cost = places.reduce((sum, place) => sum + distance(place, at, length, work) ** 2 + PENALTY[rate(place, at, length, work)], 0);
    if (cost < lowest) { lowest = cost; start = at; }
    const to = at + length * MINUTE;
    if (!cost && previous) shared.at(-1)!.to = to;
    else if (!cost) shared.push({ from: at, to });
    previous = !cost;
  }
  return { start, shared };
}
