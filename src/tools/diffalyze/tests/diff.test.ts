import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyHunk, DEFAULT_OPTIONS, diffTexts, type DiffOptions, type Range } from '../lib/diff';
import { createPatch } from '../lib/diff/patch';
import { matchSequences } from '../lib/diff/sequence';

const diff = (a: string, b: string, opts: Partial<DiffOptions> = {}) =>
  diffTexts(a, b, { ...DEFAULT_OPTIONS, ...opts });
const types = (a: string, b: string, opts: Partial<DiffOptions> = {}) =>
  diff(a, b, opts).rows.map((r) => r.t).join(' ');
const cut = (text: string, ranges: Range[] = []) => ranges.map(([f, t]) => text.slice(f, t));

/** Deterministic random numbers so failures reproduce. */
function rng(seed: number) {
  return (max: number) => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return (seed >> 8) % max;
  };
}
function randomPair(seed: number): [string, string] {
  const r = rng(seed);
  const vocab = ['alpha beta', 'gamma delta', '', '  indented', 'x', 'function foo() {', '}', 'Alpha Beta'];
  const a = Array.from({ length: r(30) }, () => vocab[r(vocab.length)]);
  const b = a.flatMap((l) => (r(5) === 0 ? [] : r(5) === 0 ? [vocab[r(vocab.length)], l] : r(8) === 0 ? [l + ' z'] : [l]));
  const end = () => (r(2) ? '\n' : '');
  return [a.join('\n') + end(), b.join('\n') + end()];
}

describe('rows', () => {
  it('handles empty input', () => {
    expect(diff('', '').rows).toEqual([]);
    expect(types('', 'a\nb')).toBe('ins ins');
    expect(types('a', '')).toBe('del');
  });
  it('pairs edited lines and finds insertions around them', () => {
    expect(types('one two three\nend', 'new line here\none two four\nend')).toBe('ins mod eq');
  });
  it('pairs lines with small word changes, and their neighbours', () => {
    expect(types('Hi\nthe parcels arrive\non Monday.', 'Hi\nthe parcel arrives\non Friday.')).toBe('eq mod mod');
  });
  it('covers every line of both sides once and in order', () => {
    for (let seed = 1; seed < 400; seed++) {
      const [a, b] = randomPair(seed);
      for (const opts of [{}, { ignoreBlankLines: true, ignoreCase: true }, { ignoreWhitespace: true }]) {
        const { rows } = diff(a, b, opts);
        const range = (s: string) => (s ? s.split('\n').map((_, i) => i) : []);
        expect(rows.filter((r) => r.a >= 0).map((r) => r.a)).toEqual(range(a));
        expect(rows.filter((r) => r.b >= 0).map((r) => r.b)).toEqual(range(b));
      }
    }
  });
  it('detects moved lines', () => {
    const { rows, stats } = diff('import alpha\none\ntwo\nthree', 'one\ntwo\nthree\nimport alpha');
    expect(stats).toMatchObject({ moved: 1, added: 0, removed: 0 });
    expect(rows[0]).toMatchObject({ t: 'del', moved: 3 });
  });
});

describe('ignore options', () => {
  it('ignores whitespace, case, blank lines and patterns', () => {
    expect(types('  a = 1', 'a=1')).toBe('mod');
    expect(types('  a = 1', 'a=1', { ignoreWhitespace: true })).toBe('eq');
    expect(types('Hello', 'hello', { ignoreCase: true })).toBe('eq');
    expect(types('a\n\nb', 'a\nb', { ignoreBlankLines: true })).toBe('eq skip eq');
    expect(types('at 10:42 ok', 'at 11:07 ok', { ignorePattern: '\\d+:\\d+' })).toBe('eq');
  });
});

describe('inline ranges', () => {
  const inline = (a: string, b: string, opts: Partial<DiffOptions> = {}) => {
    const row = diff(a, b, opts).rows[0];
    return [cut(a, row.ra), cut(b, row.rb)];
  };
  it('smart marks the differing part of similar words only', () => {
    expect(inline('the colour is red', 'the colours is blue')).toEqual([['red'], ['s', 'blue']]);
  });
  it('word marks whole words, char marks characters', () => {
    expect(inline('colour x', 'colours x', { precision: 'word' })).toEqual([['colour'], ['colours']]);
    expect(inline('colour x', 'colours x', { precision: 'char' })).toEqual([[], ['s']]);
  });
  it('marks adjusted neighbours separately and rewritten phrases together', () => {
    expect(inline('parcels arrive', 'parcel arrives')).toEqual([['s'], ['s']]);
    expect(inline('on red paper now', 'on blue card now')).toEqual([['red paper'], ['blue card']]);
  });
  it('leaves ignored patterns unmarked', () => {
    expect(inline('10:42 ran 4 jobs', '11:07 ran 5 jobs', { ignorePattern: '\\d+:\\d+' })).toEqual([['4'], ['5']]);
  });
  it('keeps emoji whole', () => {
    expect(inline('ok 😀 yes', 'ok 😁 yes', { precision: 'char' })).toEqual([['😀'], ['😁']]);
  });
});

describe('merge', () => {
  it('applying every hunk makes both sides equal', () => {
    for (let seed = 1; seed < 200; seed++) {
      const [a, b] = randomPair(seed);
      let left = a;
      let right = b;
      for (const h of diff(a, b).hunks.reverse()) {
        left = applyHunk(b, left, h, 'b');
        right = applyHunk(a, right, h, 'a');
      }
      expect(left).toBe(b);
      expect(right).toBe(a);
    }
  });
});

describe('patch', () => {
  it('applies with the system patch tool', () => {
    const dir = mkdtempSync(join(tmpdir(), 'diffalyze-'));
    for (let seed = 1; seed < 60; seed++) {
      const [a, b] = randomPair(seed);
      const patch = createPatch(a, b);
      if (!patch || !a || !b) continue;
      writeFileSync(join(dir, 'a'), a);
      writeFileSync(join(dir, 'p'), patch);
      execFileSync('patch', ['-s', '-o', join(dir, 'out'), join(dir, 'a'), join(dir, 'p')]);
      expect(readFileSync(join(dir, 'out'), 'utf8')).toBe(b);
    }
  });
  it('is empty for equal texts', () => expect(createPatch('a\n', 'a\n')).toBe(''));
});

describe('performance', () => {
  it('handles 50,000 lines with scattered edits', () => {
    const a = Array.from({ length: 50_000 }, (_, i) => `line ${i} value ${i % 97}`);
    const b = a.map((l, i) => (i % 50 === 0 ? l + ' edited' : l));
    const start = performance.now();
    expect(diff(a.join('\n'), b.join('\n')).stats.modified).toBe(1000);
    expect(performance.now() - start).toBeLessThan(4000);
  });
  it('does not blow up on repetitive, unrelated input', () => {
    const r = rng(7);
    const mk = () => Array.from({ length: 20_000 }, () => r(50));
    const start = performance.now();
    matchSequences(mk(), mk());
    expect(performance.now() - start).toBeLessThan(6000);
  });
});
