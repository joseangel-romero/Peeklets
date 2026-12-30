import { findPlace, type Place } from './cities';
import type { Work } from './plan';
import { isDate, moment, wall } from './time';

export const MAX_PLACES = 12;
export const MAX_TITLE = 80;
export const LENGTHS = [15, 30, 45, 60, 90, 120, 180] as const;

export interface Meeting { places: Place[]; date: string; start: number; length: number; work: Work; title: string }

/** Stores the time on the clock of the first city, not the offset, so it stays right if a country changes its rules. */
export function encodeMeeting({ places, start, length, work, title }: Meeting): string {
  const { date, minutes } = wall(places[0].zone, start);
  const time = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  const name = title.trim() ? `&title=${encodeURIComponent(title.trim())}` : '';
  return `#at=${date}T${time}&for=${length}&in=${places.map((place) => place.id).join(',')}&work=${work.from}-${work.to}${name}`;
}

export function decodeWork(text: string | null): Work | null {
  const [, from, to] = text?.match(/^(\d{1,2})-(\d{1,2})$/) ?? [];
  return from && +from < +to && +to <= 24 ? { from: +from, to: +to } : null;
}

/** Returns `null` for anything that is not a whole meeting. */
export function decodeMeeting(hash: string): Meeting | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const [, date, hour, minute] = params.get('at')?.match(/^([\d-]{10})T(\d\d):([03]0)$/) ?? [];
  const places = [...new Set(params.get('in')?.split(','))].slice(0, MAX_PLACES).flatMap((id) => findPlace(id) ?? []);
  const length = Number(params.get('for'));
  const work = decodeWork(params.get('work'));
  if (!date || !isDate(date) || +hour > 23 || !places.length || !LENGTHS.some((l) => l === length) || !work) return null;
  const start = moment(places[0].zone, date, +hour * 60 + +minute);
  return { places, date, start, length, work, title: (params.get('title') ?? '').slice(0, MAX_TITLE) };
}
