import type { Range } from './diff';
import type { LineToken } from './highlight';

export interface Segment { text: string; cls: string }

/** Split a line wherever syntax, change or search boundaries fall. */
export function segments(text: string, tokens: LineToken[] = [], changes: Range[] = [], hits: Range[] = []): Segment[] {
  if (!tokens.length && !changes.length && !hits.length) return [{ text, cls: '' }];
  const cuts = new Set([0, text.length]);
  for (const list of [tokens, changes, hits]) for (const [from, to] of list) { cuts.add(from); cuts.add(to); }
  const points = [...cuts].filter((p) => p <= text.length).sort((x, y) => x - y);

  const out: Segment[] = [];
  let t = 0, c = 0, h = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const from = points[i];
    while (t < tokens.length && tokens[t][1] <= from) t++;
    while (c < changes.length && changes[c][1] <= from) c++;
    while (h < hits.length && hits[h][1] <= from) h++;
    const cls = [
      tokens[t]?.[0] <= from ? tokens[t][2] : '',
      changes[c]?.[0] <= from ? 'chg' : '',
      hits[h]?.[0] <= from ? 'hit' : '',
    ].filter(Boolean).join(' ');
    out.push({ text: text.slice(from, points[i + 1]), cls });
  }
  return out;
}

export function findHits(text: string, query: string): Range[] {
  if (!query) return [];
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  return [...text.matchAll(pattern)].map((m) => [m.index, m.index + m[0].length]);
}
