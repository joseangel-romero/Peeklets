/** A page of the new document. Never modified: each change makes another one. */
export interface Page {
  id: number;
  /** The file it comes from. */
  file: number;
  /** Its place in that file, from 0. */
  index: number;
  /** Degrees added to its own rotation: 0, 90, 180 or 270. */
  turn: number;
}

export const turnBy = (pages: Page[], ids: ReadonlySet<number>, by: 90 | -90): Page[] =>
  pages.map((page) => (ids.has(page.id) ? { ...page, turn: (page.turn + by + 360) % 360 } : page));

/** Moves pages together, in their order, before the one at `to`. Returns the same list when nothing changes. */
export function moveTo(pages: Page[], ids: ReadonlySet<number>, to: number): Page[] {
  const moved = pages.filter(({ id }) => ids.has(id));
  const out = [...pages.slice(0, to).filter(({ id }) => !ids.has(id)), ...moved, ...pages.slice(to).filter(({ id }) => !ids.has(id))];
  return out.every((page, i) => page === pages[i]) ? pages : out;
}

/** Moves pages one place. Those that are apart come together next to the first or the last. */
export function step(pages: Page[], ids: ReadonlySet<number>, by: -1 | 1): Page[] {
  const places = pages.flatMap(({ id }, i) => (ids.has(id) ? [i] : []));
  if (!places.length) return pages;
  const [first, last] = [places[0], places[places.length - 1]];
  const together = last - first + 1 === places.length;
  if (by < 0) return moveTo(pages, ids, together ? Math.max(0, first - 1) : first);
  return moveTo(pages, ids, together ? Math.min(pages.length, last + 2) : last + 1);
}

export interface Part {
  file: number;
  /** Pages of the file, in ascending order, as PDF.js expects. */
  includePages: number[];
  /** The place of each one in the result. */
  pageIndices: number[];
}
/** What to take from each file. The file of the first page goes first. */
export function plan(pages: Page[]): Part[] {
  const parts = new Map<number, { index: number; at: number }[]>();
  pages.forEach(({ file, index }, at) => {
    if (!parts.has(file)) parts.set(file, []);
    parts.get(file)!.push({ index, at });
  });
  return [...parts].map(([file, list]) => {
    list.sort((a, b) => a.index - b.index);
    return { file, includePages: list.map(({ index }) => index), pageIndices: list.map(({ at }) => at) };
  });
}

/** Groups of `size` pages; the last one may be shorter. */
export function chunks(pages: Page[], size: number): Page[][] {
  const out: Page[][] = [];
  for (let i = 0; i < pages.length; i += size) out.push(pages.slice(i, i + size));
  return out;
}

/** Names that sort well in a folder: trip-01-05.pdf, trip-06-10.pdf. */
export function partNames(base: string, count: number, size: number): string[] {
  const digits = String(count).length;
  const pad = (n: number) => String(n).padStart(digits, '0');
  return Array.from({ length: Math.ceil(count / size) }, (_, i) => {
    const [from, to] = [i * size + 1, Math.min(count, (i + 1) * size)];
    return `${base}-${pad(from)}${to > from ? `-${pad(to)}` : ''}.pdf`;
  });
}
