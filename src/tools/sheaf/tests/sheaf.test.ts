import { describe, expect, it } from 'vitest';
import { chunks, moveTo, partNames, plan, step, turnBy, type Page } from '../lib/pages';

const make = (n: number): Page[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, file: 1, index: i, turn: 0 }));
const ids = (pages: Page[]) => pages.map(({ id }) => id).join('');
const set = (...list: number[]) => new Set(list);

describe('moving', () => {
  it.each([
    [[1], 3, '23145'], [[5], 0, '51234'], [[2, 4], 5, '13524'], [[2, 4], 0, '24135'], [[1, 5], 3, '23154'], [[3], 5, '12453'],
  ])('takes %j to %i', (chosen, to, result) => expect(ids(moveTo(make(5), set(...chosen), to))).toBe(result));
  it('returns the same list when nothing changes', () => {
    const pages = make(4);
    expect(moveTo(pages, set(2), 1)).toBe(pages);
    expect(moveTo(pages, set(2), 2)).toBe(pages);
    expect(step(pages, set(1), -1)).toBe(pages);
    expect(step(pages, set(3, 4), 1)).toBe(pages);
    expect(step(pages, set(), 1)).toBe(pages);
  });
  it.each([
    [[2], 1, '13245'], [[2], -1, '21345'], [[2, 3], 1, '14235'], [[3, 4], -1, '13425'], [[2, 4], -1, '12435'], [[2, 4], 1, '13245'], [[1, 5], 1, '23415'],
  ])('steps %j by %i', (chosen, by, result) => expect(ids(step(make(5), set(...chosen), by as 1 | -1))).toBe(result));
});

it('rotates in both directions and comes back to the start', () => {
  let pages = turnBy(make(2), set(1), -90);
  expect(pages.map(({ turn }) => turn)).toEqual([270, 0]);
  pages = turnBy(pages, set(1, 2), 90);
  expect(pages.map(({ turn }) => turn)).toEqual([0, 90]);
});

it('plans what to take from each file, in the order PDF.js expects', () => {
  const page = (file: number, index: number): Page => ({ id: 0, file, index, turn: 0 });
  expect(plan([page(2, 3), page(1, 0), page(2, 1), page(1, 5)])).toEqual([
    { file: 2, includePages: [1, 3], pageIndices: [2, 0] },
    { file: 1, includePages: [0, 5], pageIndices: [1, 3] },
  ]);
});

it('splits in groups, with names that sort well', () => {
  expect(chunks(make(5), 2).map(ids)).toEqual(['12', '34', '5']);
  expect(partNames('trip', 5, 2)).toEqual(['trip-1-2.pdf', 'trip-3-4.pdf', 'trip-5.pdf']);
  expect(partNames('trip', 12, 5)).toEqual(['trip-01-05.pdf', 'trip-06-10.pdf', 'trip-11-12.pdf']);
  expect(partNames('trip', 3, 10)).toEqual(['trip-1-3.pdf']);
});
