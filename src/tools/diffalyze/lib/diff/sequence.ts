/**
 * Sequence matching over interned integers.
 *
 * Strategy: trim the common ends, split on lines that are unique to both sides
 * (patience diff, which keeps functions and paragraphs intact), and solve what
 * remains with Myers' O(ND) algorithm.
 */
export type Match = [a: number, b: number];

/** Beyond this edit distance a region is treated as fully replaced. */
const MAX_EDITS = 2500;

export function matchSequences(a: ArrayLike<number>, b: ArrayLike<number>): Match[] {
  const out: Match[] = [];
  // Explicit stack: recursion depth would otherwise follow the input.
  const stack: [number, number, number, number][] = [[0, a.length, 0, b.length]];

  while (stack.length) {
    let [a0, a1, b0, b1] = stack.pop()!;
    while (a0 < a1 && b0 < b1 && a[a0] === b[b0]) out.push([a0++, b0++]);
    while (a0 < a1 && b0 < b1 && a[a1 - 1] === b[b1 - 1]) out.push([--a1, --b1]);
    if (a0 === a1 || b0 === b1) continue;

    const anchors = uniqueAnchors(a, a0, a1, b, b0, b1);
    if (!anchors.length) {
      myers(a, a0, a1, b, b0, b1, out);
      continue;
    }
    let pa = a0;
    let pb = b0;
    for (const [x, y] of anchors) {
      out.push([x, y]);
      stack.push([pa, x, pb, y]);
      pa = x + 1;
      pb = y + 1;
    }
    stack.push([pa, a1, pb, b1]);
  }
  return out.sort((m, n) => m[0] - n[0]);
}

/** Longest increasing run of elements that appear exactly once on each side. */
function uniqueAnchors(
  a: ArrayLike<number>, a0: number, a1: number,
  b: ArrayLike<number>, b0: number, b1: number,
): Match[] {
  const seenA = new Map<number, number>();
  const seenB = new Map<number, number>();
  for (let i = a0; i < a1; i++) seenA.set(a[i], seenA.has(a[i]) ? -1 : i);
  for (let j = b0; j < b1; j++) seenB.set(b[j], seenB.has(b[j]) ? -1 : j);

  const pairs: Match[] = [];
  for (const [value, i] of seenA) {
    const j = seenB.get(value);
    if (i >= 0 && j !== undefined && j >= 0) pairs.push([i, j]);
  }
  pairs.sort((m, n) => m[0] - n[0]);

  const tails: number[] = [];
  const prev = new Int32Array(pairs.length).fill(-1);
  for (let k = 0; k < pairs.length; k++) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pairs[tails[mid]][1] < pairs[k][1]) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0) prev[k] = tails[lo - 1];
    tails[lo] = k;
  }
  const result: Match[] = [];
  for (let k = tails.length ? tails[tails.length - 1] : -1; k >= 0; k = prev[k]) result.push(pairs[k]);
  return result.reverse();
}

function myers(
  a: ArrayLike<number>, a0: number, a1: number,
  b: ArrayLike<number>, b0: number, b1: number,
  out: Match[],
) {
  // Elements missing from the other side can never match, so drop them first.
  const inA = new Set<number>();
  const inB = new Set<number>();
  for (let i = a0; i < a1; i++) inA.add(a[i]);
  for (let j = b0; j < b1; j++) inB.add(b[j]);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = a0; i < a1; i++) if (inB.has(a[i])) xs.push(i);
  for (let j = b0; j < b1; j++) if (inA.has(b[j])) ys.push(j);

  const n = xs.length;
  const m = ys.length;
  if (!n || !m) return;
  const max = Math.min(n + m, MAX_EDITS);
  const offset = max + 1;
  const v = new Int32Array(2 * max + 3);
  const trace: Int32Array[] = [];

  let found = -1;
  search: for (let d = 0; d <= max; d++) {
    trace.push(v.slice(offset - d - 1, offset + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1])
        ? v[offset + k + 1]
        : v[offset + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[xs[x]] === b[ys[y]]) { x++; y++; }
      v[offset + k] = x;
      if (x >= n && y >= m) { found = d; break search; }
    }
  }
  if (found < 0) return;

  let x = n;
  let y = m;
  for (let d = found; d >= 0; d--) {
    const row = trace[d];
    const at = (k: number) => row[k + d + 1];
    const k = x - y;
    const prevK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
    const prevX = d === 0 ? 0 : at(prevK);
    const prevY = d === 0 ? 0 : prevX - prevK;
    while (x > prevX && y > prevY) { x--; y--; out.push([xs[x], ys[y]]); }
    x = prevX;
    y = prevY;
  }
}

export class Interner {
  private ids = new Map<string, number>();
  id(value: string): number {
    let id = this.ids.get(value);
    if (id === undefined) this.ids.set(value, (id = this.ids.size));
    return id;
  }
}
