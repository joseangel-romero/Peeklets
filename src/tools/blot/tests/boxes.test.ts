import { describe, expect, it } from 'vitest';
import { covered, fitToWords, inside, type Box } from '../lib/boxes';
import { pdfOfPictures } from '../lib/pdf-of-pictures';

const box = (x: number, y: number, w: number, h: number, page = 0): Box => ({ id: 1, page, x, y, w, h, kind: 'manual' });

it('keeps areas inside the page', () => {
  expect(inside(box(-10, 95, 50, 20), { w: 100, h: 100 })).toMatchObject({ x: 0, y: 80, w: 50, h: 20 });
  expect(inside(box(10, 10, 0, -5), { w: 100, h: 200 })).toMatchObject({ w: 0.5, h: 0.5 });
});
it('knows what is already covered', () => {
  expect(covered(box(10, 10, 5, 5), [box(0, 0, 50, 50)])).toBe(true);
  expect(covered(box(10, 10, 5, 5), [box(0, 0, 50, 50, 1), box(0, 0, 12, 50)])).toBe(false);
});

describe('fitToWords', () => {
  /** A line of text seen from above: # has ink. */
  const picture = (row: string) => ({ width: row.length, height: 4, data: [...row, ...row, ...row, ...row].flatMap((c, i) => { const v = c === '#' && Math.floor(i / row.length) === 1 ? 0 : 255; return [v, v, v, 255]; }) });
  const line = '    ## ## ##      ## ## ## ##      ## ##    ';
  it('grows to the ends of the word', () => {
    const { x, w } = fitToWords(picture(line), { x: 22, y: 0, w: 4, h: 4 }, 25);
    expect(line.slice(x, x + w).trim()).toBe('## ## ## ##');
  });
  it('stops at the edges of the picture, and does not go on for ever', () => {
    expect(fitToWords(picture('#'.repeat(20)), { x: 8, y: 0, w: 4, h: 4 }, 100)).toMatchObject({ x: 0, w: 20 });
    const { x, w } = fitToWords(picture('#'.repeat(200)), { x: 100, y: 0, w: 4, h: 4 }, 10);
    expect([x, w]).toEqual([85, 35]);
  });
});

it('writes a PDF whose index points to each object', async () => {
  const text = await pdfOfPictures([1, 2].map((n) => ({ jpeg: new Uint8Array([0xff, 0xd8, n]), width: 2, height: 3, w: 200, h: 300.5 }))).arrayBuffer().then((b) => new TextDecoder('latin1').decode(b));
  const start = Number(/startxref\n(\d+)/.exec(text)![1]);
  expect(text.slice(start, start + 4)).toBe('xref');
  const offsets = [...text.slice(start).matchAll(/^(\d{10}) 00000 n $/gm)].map(([, at]) => Number(at));
  expect(offsets).toHaveLength(8);
  offsets.forEach((at, i) => expect(text.slice(at).startsWith(`${i + 1} 0 obj`)).toBe(true));
  expect(text).toContain('/Count 2');
});
