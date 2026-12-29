import { describe, expect, it } from 'vitest';
import { DEFAULT_OPTIONS, diffTexts } from '../lib/diff';
import { decode, FileError, joinParagraphs } from '@/lib/files';
import { detectLanguage, highlight } from '../lib/highlight';
import { createReport } from '../lib/report';
import { findHits, segments } from '../lib/segments';
import { cleanOptions, decodeShare, encodeShare } from '../lib/share';

describe('share links', () => {
  const diff = { a: 'café 😀\n'.repeat(500), b: 'b', nameA: 'x.txt', nameB: '', opts: { ...DEFAULT_OPTIONS, ignoreCase: true } };
  it('round-trips', async () => {
    const hash = await encodeShare(diff);
    expect(hash).toMatch(/^#d=[\w-]+$/);
    expect(await decodeShare(hash)).toEqual(diff);
  });
  it('rejects junk and ignores other fragments', async () => {
    expect(await decodeShare('#faq')).toBeNull();
    await expect(decodeShare('#d=abc')).rejects.toThrow();
  });
  it('drops unknown option values', () => expect(cleanOptions({ precision: 'x', ignoreCase: 'yes' })).toEqual(DEFAULT_OPTIONS));
});

describe('highlighting', () => {
  it('keeps scopes across lines and counts entities as one character', () => {
    const [first, second] = highlight('/* a <\n b */ x', 'javascript');
    expect(first).toEqual([[0, 6, 'hljs-comment']]);
    expect(second).toEqual([[0, 5, 'hljs-comment']]);
  });
  it('detects by extension and leaves prose alone', () => {
    expect(detectLanguage(['a.yml'], '')).toBe('yaml');
    expect(detectLanguage(['notes.txt'], 'const a = 1')).toBe('plain');
    expect(detectLanguage([], 'The meeting is on Tuesday at noon, please bring the notes.')).toBe('plain');
  });
});

it('segments rebuild the original text', () => {
  const text = 'const total = 10';
  const parts = segments(text, [[0, 5, 'hljs-keyword']], [[3, 8]], findHits(text, 'TOTAL'));
  expect(parts.map((p) => p.text).join('')).toBe(text);
  expect(parts.find((p) => p.cls === 'chg hit')?.text).toBe('to');
});

it('decodes legacy encodings and rejects binaries', () => {
  expect(decode(new Uint8Array([0x63, 0x61, 0x66, 0xe9]))).toBe('café');
  expect(() => decode(new Uint8Array([1, 0, 2]))).toThrow(FileError);
});

it('rejoins wrapped PDF lines but keeps paragraphs apart', () => {
  const line = (text: string, y: number, end = 500) => ({ text, x: 50, end, y, size: 10 });
  expect(joinParagraphs([line('A long line that', 700), line('wraps.', 688, 90), line('Next.', 676, 90)]))
    .toEqual(['A long line that wraps.', 'Next.']);
});

it('escapes text in the HTML report', () => {
  const result = diffTexts('<script>1', '<script>2', DEFAULT_OPTIONS);
  const html = createReport(result, ['<script>1'], ['<script>2'], '<a>', 'b', 'en');
  expect(html).not.toContain('<script>');
  expect(html).not.toContain('<a>');
});
