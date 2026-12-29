import { encode, loadEncoder } from './encode';
import { fit, type Format } from './formats';
import { clean, inspect } from './metadata';

export interface ConvertRequest {
  file: File;
  format: Format;
  quality: number;
  maxW: number | null;
  maxH: number | null;
  /** Also returns a small picture for the list. */
  thumb: boolean;
}
export type ConvertProblem = 'damaged' | 'blocked' | 'offline' | 'failed';
export interface Converted {
  blob: Blob;
  w: number;
  h: number;
  /** The original pixels were kept, because encoding them again would not make the file smaller. */
  kept: boolean;
  thumb?: Blob;
}
export type ConvertResult = Converted | { problem: ConvertProblem };

const THUMB = 96;
type Source = ImageBitmap | OffscreenCanvas;

function canvas(w: number, h: number, opaque = false) {
  const ctx = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  // JPEG has no transparency, and would show it as black.
  if (opaque) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
  return ctx;
}

/** Halves the image until it is close to the final size. One big step would skip pixels and look jagged. */
function shrink(source: Source, w: number, h: number): Source {
  while (source.width >= w * 2 && source.height >= h * 2) {
    const half = canvas(Math.ceil(source.width / 2), Math.ceil(source.height / 2));
    half.drawImage(source, 0, 0, half.canvas.width, half.canvas.height);
    source = half.canvas;
  }
  return source;
}

/** Reads the pixels in strips: phones refuse canvases as large as their own photos. */
function pixels(source: Source, w: number, h: number, opaque: boolean): Uint8Array {
  const data = new Uint8Array(w * h * 4);
  const rows = Math.min(h, Math.max(1, Math.floor(4_000_000 / w)));
  for (let y = 0; y < h; y += rows) {
    const n = Math.min(rows, h - y);
    const ctx = canvas(w, n, opaque);
    ctx.drawImage(source, 0, -y, w, h);
    data.set(ctx.getImageData(0, 0, w, n).data, y * w * 4);
  }
  return data;
}

async function png(source: Source, w: number, h: number): Promise<Blob> {
  const ctx = canvas(w, h);
  ctx.drawImage(shrink(source, w, h), 0, 0, w, h);
  const bytes = new Uint8Array(await (await ctx.canvas.convertToBlob()).arrayBuffer());
  // Safari adds an Exif block of its own, and Firefox a private one.
  return new Blob([clean(bytes, inspect(bytes)) ?? bytes], { type: 'image/png' });
}

/** Some browsers protect against tracking by returning false pixels, which would ruin the image. */
function pixelsAreFalse() {
  const ctx = canvas(8, 8);
  ctx.fillStyle = 'rgb(10, 200, 90)';
  ctx.fillRect(0, 0, 8, 8);
  return ctx.getImageData(0, 0, 8, 8).data.some((v, i) => Math.abs(v - [10, 200, 90, 255][i % 4]) > 8);
}

async function convert({ file, format, quality, maxW, maxH, thumb }: ConvertRequest): Promise<ConvertResult> {
  if (pixelsAreFalse()) return { problem: 'blocked' };
  if (format !== 'png') try { await loadEncoder(format); } catch { return { problem: 'offline' }; }

  let bitmap: ImageBitmap;
  // Applies the orientation of the photo, so the result does not need it.
  try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { return { problem: 'damaged' }; }
  try {
    const { w, h } = fit(bitmap.width, bitmap.height, maxW, maxH);
    const same = w === bitmap.width && h === bitmap.height;
    let blob = format === 'png'
      ? await png(bitmap, w, h)
      : new Blob([await encode(format, pixels(shrink(bitmap, w, h), w, h, format === 'jpeg'), w, h, quality)], { type: `image/${format}` });

    let kept = false;
    if (same) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const info = inspect(bytes);
      const cleaned = info.format === format ? clean(bytes, info) : null;
      if (cleaned && cleaned.length <= blob.size) { blob = new Blob([cleaned], { type: `image/${format}` }); kept = true; }
    }
    const small = fit(bitmap.width, bitmap.height, THUMB, THUMB);
    return { blob, w, h, kept, thumb: thumb ? await png(bitmap, small.w, small.h) : undefined };
  } finally { bitmap.close(); }
}

self.onmessage = async (e: MessageEvent<ConvertRequest>) => {
  let result: ConvertResult;
  try { result = await convert(e.data); } catch { result = { problem: 'failed' }; }
  self.postMessage(result);
};
