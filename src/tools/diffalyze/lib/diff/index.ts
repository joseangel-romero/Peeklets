import { diffInline } from './inline';
import { Interner, matchSequences, type Match } from '@/lib/sequence';
import type { DiffOptions, DiffResult, Hunk, Row } from './types';

export * from './types';

const EOL = /\r\n|\n|\r/;

export const splitLines = (text: string): string[] => (text === '' ? [] : text.split(EOL));

const detectEol = (text: string): string => EOL.exec(text)?.[0] ?? '\n';

/** Lines pair up as an edit when at least this share of their words is common. */
const MIN_SIMILARITY = 0.4;
/** Enough for a line whose neighbours are already paired. */
const MIN_NEIGHBOUR_SIMILARITY = 0.2;
/** Above this many candidate pairs, fall back to pairing lines in order. */
const MAX_PAIRING_CELLS = 40_000;
/** Longer lines (minified code, data URIs) are marked as a whole. */
const MAX_INLINE_LENGTH = 20_000;

function lineKeys(lines: string[], opts: DiffOptions): string[] {
  const pattern = opts.ignorePattern ? new RegExp(opts.ignorePattern, 'g') : null;
  return lines.map((line) => {
    let key = line;
    if (pattern) key = key.replace(pattern, '');
    if (opts.ignoreWhitespace) key = key.replace(/\s+/g, '');
    if (opts.ignoreCase) key = key.toLowerCase();
    return key;
  });
}

export function diffTexts(textA: string, textB: string, opts: DiffOptions): DiffResult {
  const linesA = splitLines(textA);
  const linesB = splitLines(textB);
  const keysA = lineKeys(linesA, opts);
  const keysB = lineKeys(linesB, opts);

  const significant = (keys: string[]) =>
    keys.flatMap((key, i) => (opts.ignoreBlankLines && !key.trim() ? [] : [i]));
  const idxA = significant(keysA);
  const idxB = significant(keysB);
  const ids = new Interner();
  const matches = matchSequences(
    idxA.map((i) => ids.id(keysA[i])),
    idxB.map((j) => ids.id(keysB[j])),
  );

  const rows: Row[] = [];
  const isBlank = (keys: string[], i: number) => opts.ignoreBlankLines && !keys[i].trim();

  /** Emit the lines between two aligned positions, none of which match. */
  const emitSpan = (a0: number, a1: number, b0: number, b1: number) => {
    let i = a0;
    let j = b0;
    // Ignored blank lines on both sides line up with each other.
    while (i < a1 && j < b1 && isBlank(keysA, i) && isBlank(keysB, j)) rows.push({ t: 'eq', a: i++, b: j++ });
    for (; i < a1; i++) rows.push({ t: isBlank(keysA, i) ? 'skip' : 'del', a: i, b: -1 });
    for (; j < b1; j++) rows.push({ t: isBlank(keysB, j) ? 'skip' : 'ins', a: -1, b: j });
  };

  const emitGap = (a0: number, a1: number, b0: number, b1: number) => {
    let i = a0;
    let j = b0;
    for (const [x, y] of pairSimilar(keysA, a0, a1, keysB, b0, b1, isBlank)) {
      emitSpan(i, x, j, y);
      const row: Row = { t: 'mod', a: x, b: y };
      if (linesA[x].length <= MAX_INLINE_LENGTH && linesB[y].length <= MAX_INLINE_LENGTH) {
        Object.assign(row, diffInline(linesA[x], linesB[y], opts));
      }
      rows.push(row);
      i = x + 1;
      j = y + 1;
    }
    emitSpan(i, a1, j, b1);
  };

  let i = 0;
  let j = 0;
  for (const [mi, mj] of matches) {
    const x = idxA[mi];
    const y = idxB[mj];
    emitGap(i, x, j, y);
    rows.push({ t: 'eq', a: x, b: y });
    i = x + 1;
    j = y + 1;
  }
  emitGap(i, linesA.length, j, linesB.length);

  markMoves(rows, keysA, keysB);
  return { rows, hunks: findHunks(rows), stats: countStats(rows) };
}

/** Compare words by their start, so "parcel" and "parcels" count as shared. */
const STEM = 5;

const wordsOf = (line: string) => line.match(/[\p{L}\p{N}_]+|[^\p{L}\p{N}_\s]/gu) ?? [];

/** Dice coefficient over words, weighted by length so punctuation counts little. */
function similarity(a: Map<string, number>, b: Map<string, number>, total: number): number {
  let shared = 0;
  for (const [word, count] of a) shared += Math.min(count, b.get(word) ?? 0) * word.length;
  return total ? (2 * shared) / total : 0;
}

function pairSimilar(
  keysA: string[], a0: number, a1: number,
  keysB: string[], b0: number, b1: number,
  isBlank: (keys: string[], i: number) => boolean,
): Match[] {
  const bag = (key: string) => {
    const words = new Map<string, number>();
    let size = 0;
    for (const word of wordsOf(key.slice(0, 2000))) { const w = word.slice(0, STEM); words.set(w, (words.get(w) ?? 0) + 1); size += w.length; }
    return { words, size };
  };
  const collect = (keys: string[], from: number, to: number) => {
    const list: ({ at: number } & ReturnType<typeof bag>)[] = [];
    for (let i = from; i < to; i++) if (!isBlank(keys, i)) list.push({ at: i, ...bag(keys[i]) });
    return list;
  };
  if (a0 === a1 || b0 === b1) return [];
  const as = collect(keysA, a0, a1);
  const bs = collect(keysB, b0, b1);
  const n = as.length;
  const m = bs.length;
  if (!n || !m) return [];

  // A lone replaced line is an edit even when little of it survives.
  if (n === 1 && m === 1) return as[0].size && bs[0].size ? [[as[0].at, bs[0].at]] : [];

  const similar = (i: number, j: number) => similarity(as[i].words, bs[j].words, as[i].size + bs[j].size);
  const score = (i: number, j: number) => {
    const s = similar(i, j);
    return s >= MIN_SIMILARITY ? s : 0;
  };
  const pairs: Match[] = [];
  if (n * m > MAX_PAIRING_CELLS) {
    for (let k = 0; k < Math.min(n, m); k++) if (score(k, k)) pairs.push([as[k].at, bs[k].at]);
    return pairs;
  }

  // Best-scoring order-preserving alignment.
  const w = m + 1;
  const best = new Float64Array((n + 1) * w);
  const scores = new Float64Array(n * m);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const s = (scores[i * m + j] = score(i, j));
      best[i * w + j] = Math.max(
        best[(i + 1) * w + j],
        best[i * w + j + 1],
        s ? s + best[(i + 1) * w + j + 1] : 0,
      );
    }
  }
  // Between paired lines, equally long leftovers most likely correspond one to one.
  let lastI = 0;
  let lastJ = 0;
  const pairLeftovers = (i: number, j: number) => {
    if (pairs.length && i - lastI === j - lastJ) {
      for (let k = 0; k < i - lastI; k++) {
        if (similar(lastI + k, lastJ + k) >= MIN_NEIGHBOUR_SIMILARITY) pairs.push([as[lastI + k].at, bs[lastJ + k].at]);
      }
    }
    lastI = i + 1;
    lastJ = j + 1;
  };
  for (let i = 0, j = 0; i < n && j < m;) {
    const s = scores[i * m + j];
    const here = best[i * w + j];
    if (s && here === s + best[(i + 1) * w + j + 1]) {
      pairLeftovers(i, j);
      pairs.push([as[i++].at, bs[j++].at]);
    } else if (here === best[(i + 1) * w + j]) i++;
    else j++;
  }
  pairLeftovers(n, m);
  return pairs;
}

/** A removed line that reappears elsewhere was moved, provided it is distinctive. */
function markMoves(rows: Row[], keysA: string[], keysB: string[]) {
  const removed = new Map<string, Row | null>();
  const added = new Map<string, Row | null>();
  for (const row of rows) {
    if (row.t !== 'del' && row.t !== 'ins') continue;
    const key = row.t === 'del' ? keysA[row.a] : keysB[row.b];
    if (key.replace(/[^\p{L}\p{N}]/gu, '').length < 6) continue;
    const map = row.t === 'del' ? removed : added;
    map.set(key, map.has(key) ? null : row);
  }
  for (const [key, from] of removed) {
    const to = added.get(key);
    if (!from || !to) continue;
    from.moved = to.b;
    to.moved = from.a;
  }
}

function findHunks(rows: Row[]): Hunk[] {
  const hunks: Hunk[] = [];
  let a = 0;
  let b = 0;
  let open: Hunk | null = null;
  rows.forEach((row, index) => {
    if (row.t === 'eq' || row.t === 'skip') open = null;
    else if (!open) {
      open = { rowFrom: index, rowTo: index, aFrom: a, aTo: a, bFrom: b, bTo: b };
      hunks.push(open);
    }
    if (row.a >= 0) a = row.a + 1;
    if (row.b >= 0) b = row.b + 1;
    if (open) Object.assign(open, { rowTo: index + 1, aTo: a, bTo: b });
  });
  return hunks;
}

function countStats(rows: Row[]) {
  const stats = { added: 0, removed: 0, modified: 0, moved: 0, unchanged: 0 };
  for (const row of rows) {
    if (row.t === 'eq') stats.unchanged++;
    else if (row.t === 'mod') stats.modified++;
    else if (row.moved !== undefined) { if (row.t === 'del') stats.moved++; }
    else if (row.t === 'del') stats.removed++;
    else if (row.t === 'ins') stats.added++;
  }
  return stats;
}

/** Copy one hunk from a side onto the other and return the new target text. */
export function applyHunk(source: string, target: string, hunk: Hunk, from: 'a' | 'b'): string {
  const src = splitLines(source);
  const dst = splitLines(target);
  const [s0, s1, d0, d1] = from === 'a'
    ? [hunk.aFrom, hunk.aTo, hunk.bFrom, hunk.bTo]
    : [hunk.bFrom, hunk.bTo, hunk.aFrom, hunk.aTo];
  return [...dst.slice(0, d0), ...src.slice(s0, s1), ...dst.slice(d1)].join(detectEol(target || source));
}

export function replaceLine(text: string, line: number, value: string): string {
  const lines = splitLines(text);
  lines[line] = value;
  return lines.join(detectEol(text));
}
