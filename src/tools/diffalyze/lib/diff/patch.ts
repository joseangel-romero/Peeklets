import { Interner, matchSequences } from '@/lib/sequence';

const CONTEXT = 3;

/**
 * Standard unified diff. Always exact: ignore options affect what you see, but a
 * patch that skipped whitespace would not apply cleanly.
 */
export function createPatch(a: string, b: string, nameA = 'original', nameB = 'changed'): string {
  // Split only on \n and keep it, so a missing final newline counts as a change.
  const split = (text: string) => text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  const linesA = split(a);
  const linesB = split(b);
  const ids = new Interner();
  const matches = matchSequences(linesA.map((l) => ids.id(l)), linesB.map((l) => ids.id(l)));

  const edits: [number, number, number, number][] = [];
  let i = 0;
  let j = 0;
  for (const [x, y] of [...matches, [linesA.length, linesB.length]]) {
    if (x > i || y > j) edits.push([i, x, j, y]);
    i = x + 1;
    j = y + 1;
  }
  if (!edits.length) return '';

  const groups: (typeof edits)[] = [];
  for (const edit of edits) {
    const group = groups[groups.length - 1];
    if (group && edit[0] - group[group.length - 1][1] <= CONTEXT * 2) group.push(edit);
    else groups.push([edit]);
  }

  const line = (sign: string, text: string) =>
    text.endsWith('\n') ? sign + text : `${sign}${text}\n\\ No newline at end of file\n`;
  const range = (start: number, count: number) => `${count ? start + 1 : start},${count}`;

  let out = `--- ${nameA}\n+++ ${nameB}\n`;
  for (const group of groups) {
    const first = group[0];
    const last = group[group.length - 1];
    const lead = Math.min(CONTEXT, first[0]);
    const tail = Math.min(CONTEXT, linesA.length - last[1]);
    const a0 = first[0] - lead;
    const b0 = first[2] - lead;
    out += `@@ -${range(a0, last[1] + tail - a0)} +${range(b0, last[3] + tail - b0)} @@\n`;
    let at = a0;
    for (const [ea0, ea1, eb0, eb1] of group) {
      for (; at < ea0; at++) out += line(' ', linesA[at]);
      for (; at < ea1; at++) out += line('-', linesA[at]);
      for (let k = eb0; k < eb1; k++) out += line('+', linesB[k]);
    }
    for (; at < last[1] + tail; at++) out += line(' ', linesA[at]);
  }
  return out;
}
