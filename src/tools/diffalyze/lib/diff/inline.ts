import { Interner, matchSequences } from '@/lib/sequence';
import type { DiffOptions, Range } from './types';

interface Token { from: number; to: number; key: string }

const WORDS = /[\p{L}\p{N}\p{M}_]+|\s+|[^\p{L}\p{N}\p{M}_\s]/gu;

interface Normalise { ignoreCase: boolean; ignoreWhitespace: boolean; masked: Range[] }

function tokenise(text: string, mode: 'word' | 'char', opts: Normalise, base = 0): Token[] {
  const tokens: Token[] = [];
  const add = (value: string, from: number) => {
    if (opts.ignoreWhitespace && !value.trim()) return;
    if (opts.masked.some(([start, end]) => from < end && from + value.length > start)) return;
    tokens.push({ from, to: from + value.length, key: opts.ignoreCase ? value.toLowerCase() : value });
  };
  if (mode === 'word') {
    for (const m of text.matchAll(WORDS)) add(m[0], base + m.index);
  } else {
    let at = base;
    for (const char of text) { add(char, at); at += char.length; }
  }
  return tokens;
}

interface Edit { a: [number, number]; b: [number, number] }

function editsBetween(ta: Token[], tb: Token[]): Edit[] {
  const ids = new Interner();
  const matches = matchSequences(ta.map((t) => ids.id(t.key)), tb.map((t) => ids.id(t.key)));
  const edits: Edit[] = [];
  let i = 0;
  let j = 0;
  for (const [x, y] of [...matches, [ta.length, tb.length]]) {
    if (x > i || y > j) edits.push({ a: [i, x], b: [j, y] });
    i = x + 1;
    j = y + 1;
  }
  return edits;
}

/** Join edits separated only by whitespace so a rewritten phrase reads as one change. */
function joinAcrossSpaces(edits: Edit[], ta: Token[], isAdjustment: (e: Edit) => boolean): Edit[] {
  const out: Edit[] = [];
  for (const edit of edits) {
    const last = out[out.length - 1];
    const gap = last && ta.slice(last.a[1], edit.a[0]);
    const replaces = (e: Edit) => e.a[1] > e.a[0] && e.b[1] > e.b[0] && !isAdjustment(e);
    if (last && gap && gap.length === 1 && !gap[0].key.trim() && replaces(last) && replaces(edit)) {
      last.a[1] = edit.a[1];
      last.b[1] = edit.b[1];
    } else out.push({ a: [...edit.a], b: [...edit.b] });
  }
  return out;
}

const span = (tokens: Token[], [from, to]: [number, number]): Range | null =>
  to > from ? [tokens[from].from, tokens[to - 1].to] : null;

function pushRange(list: Range[], range: Range | null) {
  if (!range) return;
  const last = list[list.length - 1];
  if (last && last[1] === range[0]) last[1] = range[1];
  else list.push([...range]);
}

export function diffInline(a: string, b: string, options: DiffOptions): { ra: Range[]; rb: Range[] } {
  const { ignorePattern, precision } = options;
  const maskOf = (text: string): Range[] => ignorePattern
    ? [...text.matchAll(new RegExp(ignorePattern, 'g'))].map((m) => [m.index, m.index + m[0].length])
    : [];
  const optsA: Normalise = { ...options, masked: maskOf(a) };
  const optsB: Normalise = { ...options, masked: maskOf(b) };
  const ra: Range[] = [];
  const rb: Range[] = [];
  const mode = precision === 'char' ? 'char' : 'word';
  const ta = tokenise(a, mode, optsA);
  const tb = tokenise(b, mode, optsB);
  let edits = editsBetween(ta, tb);
  const adjusted = (edit: Edit) => {
    const one = edit.a[1] - edit.a[0] === 1 && edit.b[1] - edit.b[0] === 1;
    return one ? refineWord(a, b, span(ta, edit.a)!, span(tb, edit.b)!, optsA, optsB) : null;
  };
  if (precision === 'smart') edits = joinAcrossSpaces(edits, ta, (e) => adjusted(e) !== null);

  for (const edit of edits) {
    const sa = span(ta, edit.a);
    const sb = span(tb, edit.b);
    const refined = precision === 'smart' ? adjusted(edit) : null;
    pushRange(ra, refined ? refined.a : sa);
    pushRange(rb, refined ? refined.b : sb);
  }
  return { ra, rb };
}

/** For close variants such as "colour" and "colours", mark only the differing middle. */
function refineWord(
  a: string, b: string, sa: Range, sb: Range, optsA: Normalise, optsB: Normalise,
): { a: Range | null; b: Range | null } | null {
  const ca = tokenise(a.slice(...sa), 'char', optsA, sa[0]);
  const cb = tokenise(b.slice(...sb), 'char', optsB, sb[0]);
  const shortest = Math.min(ca.length, cb.length);
  let start = 0;
  while (start < shortest && ca[start].key === cb[start].key) start++;
  let end = 0;
  while (end < shortest - start && ca[ca.length - 1 - end].key === cb[cb.length - 1 - end].key) end++;
  if ((start + end) / Math.max(ca.length, cb.length) < 0.6) return null;
  return { a: span(ca, [start, ca.length - end]), b: span(cb, [start, cb.length - end]) };
}
