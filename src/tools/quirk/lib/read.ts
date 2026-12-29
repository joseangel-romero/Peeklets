import { LatestJob } from '@/lib/latest-job';
import { pixelsAreFalse } from '@/lib/pixels';
import { contrast, toCanvas, type Code, type Look } from './code';
import type { Found, ReadRequest, ReadResult } from './read.worker';

export type { Found };
export type ReadProblem = 'offline' | 'failed' | 'blocked';
export class ReadError extends Error {
  constructor(public problem: ReadProblem) { super(problem); }
}

const job = new LatestJob<ReadRequest, ReadResult>(() => new Worker(new URL('./read.worker.ts', import.meta.url), { type: 'module' }), 30_000);
export const stopReading = () => job.stop();

/** Resolves to `null` when a newer request takes its place. */
async function run(images: ImageData[], search: boolean): Promise<Found[][] | null> {
  if (pixelsAreFalse()) throw new ReadError('blocked');
  const result = await job.run({ images, search }).catch(() => ({ problem: 'failed' as const }));
  if (!result) return null;
  if ('problem' in result) { job.stop(); throw new ReadError(result.problem); }
  return result.found;
}

/** Opens a picture of any kind the browser can show. */
export async function openPicture(file: File): Promise<{ url: string; el: HTMLImageElement; w: number; h: number }> {
  const url = URL.createObjectURL(file);
  const el = new Image();
  el.src = url;
  try { await el.decode(); } catch (e) { URL.revokeObjectURL(url); throw e; }
  // An SVG may not say its size.
  return { url, el, w: el.naturalWidth || 512, h: el.naturalHeight || 512 };
}

function pixels(source: CanvasImageSource, w: number, h: number, smooth = true): ImageData {
  const ctx = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!;
  // Transparent codes are usually dark, and would vanish on black.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = smooth;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

/** Finds the codes of a picture, with their corners as a fraction of its size. */
export async function readPicture({ el, w, h }: { el: HTMLImageElement; w: number; h: number }): Promise<Found[] | null> {
  const longest = Math.max(w, h);
  // The first size is quick and finds almost everything; the last one finds small codes in large photos.
  const sides = longest < 500 ? [longest, longest * 3] : [Math.min(longest, 1600), ...(longest > 1600 ? [Math.min(longest, 4000)] : [])];
  for (const side of sides) {
    const scale = side / longest;
    const image = pixels(el, Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)), scale <= 1);
    const found = await run([image], true);
    if (!found) return null;
    if (found[0].length) return found[0].map(({ text, corners }) => ({ text, corners: corners.map(({ x, y }) => ({ x: x / image.width, y: y / image.height })) }));
  }
  return [];
}

/** Modules per side from which the squares are too small for many cameras, unless printed very large. */
const DENSE = 101;

/** good: any phone should read it. weak: it may be hard to read. bad: it cannot be read. */
export type Verdict = 'good' | 'weak' | 'bad';

/** Reads a new code as a phone would: once as it is, and once small and blurred. */
export async function check(code: Code, look: Look, text: string): Promise<Verdict | null> {
  const sharp = toCanvas(code, look, 4);
  const small = Math.round(sharp.width * 0.6);
  const found = await run([pixels(sharp, sharp.width, sharp.height), pixels(sharp, small, small)], false);
  if (!found) return null;
  const [clear, blurred] = found.map((list) => list[0]?.text === text);
  if (!clear) return 'bad';
  return blurred && code.size < DENSE && contrast(look.dark, look.light) >= 4 ? 'good' : 'weak';
}
