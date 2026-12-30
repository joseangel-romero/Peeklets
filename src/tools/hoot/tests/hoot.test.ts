import { describe, expect, it } from 'vitest';
import { toCalendar } from '../lib/calendar';
import { cities, findPlace, search, type Place } from '../lib/cities';
import { best, rate, stateAt } from '../lib/plan';
import { decodeMeeting, encodeMeeting } from '../lib/share';
import { dayOf, hours, isDate, moment, offset, slots, wall } from '../lib/time';

const at = (iso: string) => Date.parse(iso);
const place = (id: string) => findPlace(id) as Place;
const work = { from: 9, to: 18 };
const country = (code: string) => new Intl.DisplayNames('es', { type: 'region' }).of(code)!;

describe('cities', () => {
  it('have a valid zone and their own name in links', () => {
    for (const { zone } of cities) expect(() => offset(zone, 0)).not.toThrow();
    expect(new Set(cities.map((c) => c.id)).size).toBe(cities.length);
    for (const { id, names } of cities) { expect(id).toMatch(/^[a-z-]+$/); expect(Object.values(names).every(Boolean)).toBe(true); }
  });
  it.each([['tokio', 'tokyo'], ['TOKYO', 'tokyo'], ['mexico', 'mexico-city'], ['nueva y', 'new-york'], ['Japón', 'tokyo'], ['sao', 'sao-paulo'], ['londres', 'london'], ['york', 'new-york']])('searching %s finds %s', (text, id) => {
    expect(search(text, 'es', country)[0].id).toBe(id);
  });
  it('finds the zones that only the browser knows, once', () => {
    expect(search('boise', 'en', country).map((p) => p.id)).toEqual(['America/Boise']);
    expect(search('kolkata', 'en', country).map((p) => p.id)).toEqual(['kolkata']);
    expect(search('zzz', 'en', country)).toEqual([]);
  });
});

describe('time', () => {
  it('uses the offset of the chosen date', () => {
    expect(offset('Europe/Madrid', at('2027-01-15T12:00Z'))).toBe(60);
    expect(offset('Europe/Madrid', at('2027-07-15T12:00Z'))).toBe(120);
    expect(offset('Asia/Katmandu', at('2027-01-15T12:00Z'))).toBe(345);
    expect(offset('America/St_Johns', at('2027-01-15T12:00Z'))).toBe(-210);
  });
  it('knows that America and Europe do not change clocks on the same day', () => {
    const gap = (date: string) => { const t = moment('Europe/Madrid', date, 15 * 60); return wall('America/New_York', t).minutes / 60; };
    expect([gap('2027-03-10'), gap('2027-03-17'), gap('2027-03-31')]).toEqual([9, 10, 9]);
  });
  it('gives back the same time in every zone and day of a year', () => {
    for (const zone of ['Europe/Madrid', 'America/New_York', 'Asia/Katmandu', 'Australia/Lord_Howe', 'Pacific/Auckland', 'America/Santiago', 'Africa/Casablanca']) {
      for (let day = 0; day < 365; day++) {
        const date = new Date(Date.UTC(2027, 0, 1 + day)).toISOString().slice(0, 10);
        expect(wall(zone, moment(zone, date, 720))).toMatchObject({ date, minutes: 720 });
      }
    }
  });
  it('moves forward a time that clocks skip, and takes the first of a repeated one', () => {
    expect(moment('Europe/Madrid', '2027-03-28', 150)).toBe(at('2027-03-28T01:30Z'));
    expect(moment('Europe/Madrid', '2027-10-31', 150)).toBe(at('2027-10-31T00:30Z'));
  });
  it('has days of 23 and 25 hours', () => {
    expect(slots('Europe/Madrid', '2027-03-28')).toHaveLength(46);
    expect(slots('Europe/Madrid', '2027-10-31')).toHaveLength(50);
    expect(slots('Europe/Madrid', '2027-05-05')).toHaveLength(48);
  });
  it('cuts a day at the hours of another place', () => {
    const [start, end] = dayOf('Europe/Madrid', '2027-01-15');
    const kathmandu = hours('Asia/Katmandu', start, end);
    expect(kathmandu.slice(0, 2).map((h) => [(h.to - h.from) / 60000, h.minutes])).toEqual([[15, 285], [60, 300]]);
    for (const list of [kathmandu, hours('America/New_York', ...dayOf('Europe/Madrid', '2027-11-07')), hours('Australia/Lord_Howe', ...dayOf('Europe/Madrid', '2027-04-03'))]) {
      list.forEach((h, i) => i && expect(h.from).toBe(list[i - 1].to));
    }
    expect(kathmandu.at(-1)!.to).toBe(end);
  });
  it('rejects dates that do not exist', () => {
    expect(['2027-02-30', '2027-13-01', '27-01-01', ''].some(isDate)).toBe(false);
    expect(isDate('2028-02-29')).toBe(true);
  });
});

describe('plan', () => {
  it('tells work, free time, night and days off apart', () => {
    const state = (weekday: number, hour: number, id = 'madrid') => stateAt({ weekday, minutes: hour * 60 }, place(id), work);
    expect([state(3, 9), state(3, 17.75), state(3, 18), state(3, 8), state(3, 22), state(3, 3), state(6, 10), state(6, 23)]).toEqual(['work', 'work', 'awake', 'awake', 'night', 'night', 'weekend', 'night']);
    expect([state(5, 10, 'riyadh'), state(0, 10, 'riyadh')]).toEqual(['weekend', 'work']);
    expect(stateAt({ weekday: 3, minutes: 23 * 60 }, place('madrid'), { from: 20, to: 24 })).toBe('work');
  });
  it('is as bad as the worst part of the meeting', () => {
    expect(rate(place('madrid'), at('2027-01-13T16:30Z'), 30, work)).toBe('work');
    expect(rate(place('madrid'), at('2027-01-13T16:30Z'), 60, work)).toBe('awake');
  });
  it('finds the hours that everyone shares', () => {
    const { start, shared } = best(['madrid', 'new-york'].map(place), '2027-01-13', 60, work);
    expect(new Date(start).toISOString()).toBe('2027-01-13T14:00:00.000Z');
    expect(shared).toEqual([{ from: at('2027-01-13T14:00Z'), to: at('2027-01-13T17:00Z') }]);
  });
  it('keeps shared hours together for short meetings', () => {
    expect(best([place('madrid')], '2027-01-13', 15, work).shared).toEqual([{ from: at('2027-01-13T08:00Z'), to: at('2027-01-13T16:45Z') }]);
  });
  it('avoids the night when nothing suits everyone', () => {
    const places = ['madrid', 'los-angeles'].map(place);
    const { start, shared } = best(places, '2027-01-13', 60, work);
    expect(shared).toEqual([]);
    expect(places.map((p) => rate(p, start, 60, work))).not.toContain('night');
  });
  it('always proposes a time of the chosen day', () => {
    const { start } = best(['madrid', 'tokyo', 'los-angeles', 'sydney'].map(place), '2027-01-16', 180, work);
    expect(wall('Europe/Madrid', start).date).toBe('2027-01-16');
  });
});

describe('links', () => {
  const meeting = { places: ['madrid', 'America/Boise', 'tokyo'].map(place), date: '2027-01-13', start: at('2027-01-13T14:30Z'), length: 45, work, title: 'Año & más #1' };
  it('come back the same', () => {
    expect(encodeMeeting({ ...meeting, title: '' })).toBe('#at=2027-01-13T15:30&for=45&in=madrid,America/Boise,tokyo&work=9-18');
    expect(decodeMeeting(encodeMeeting(meeting))).toEqual(meeting);
  });
  it.each(['', '#x', '#at=2027-01-13T15:30&for=45&in=nowhere&work=9-18', '#at=2027-02-30T15:30&for=45&in=madrid&work=9-18', '#at=2027-01-13T25:00&for=45&in=madrid&work=9-18', '#at=2027-01-13T15:30&for=7&in=madrid&work=9-18', '#at=2027-01-13T15:30&for=45&in=madrid&work=18-9', '#%E0%A4%A'])('%s is not a meeting', (hash) => expect(decodeMeeting(hash)).toBe(null));
  it('drops what is not a place', () => {
    expect(decodeMeeting('#at=2027-01-13T15:30&for=45&in=madrid,madrid,a/b,<b>,Mars/Base&work=9-18')!.places.map((p) => p.id)).toEqual(['madrid']);
  });
});

describe('calendar', () => {
  it('writes the event in UTC, with short lines', () => {
    const text = toCalendar({ id: 'x', now: 0, start: at('2027-01-13T14:30Z'), length: 45, title: 'Plan; a, b', description: `Madrid\n${'ñ'.repeat(90)}`, url: 'https://example.com/#a' });
    expect(text).toContain('DTSTART:20270113T143000Z\r\nDTEND:20270113T151500Z\r\nSUMMARY:Plan\\; a\\, b\r\nDESCRIPTION:Madrid\\n');
    for (const line of text.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(text.replaceAll('\r\n ', '')).toContain('ñ'.repeat(90));
  });
});
