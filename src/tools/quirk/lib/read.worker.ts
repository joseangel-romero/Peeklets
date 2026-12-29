import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import wasm from 'zxing-wasm/reader/zxing_reader.wasm?url';

export interface ReadRequest {
  images: ImageData[];
  /** Looks for every code in the first image that has any. Otherwise, reads the single code of each image. */
  search: boolean;
}
export interface Found { text: string; corners: { x: number; y: number }[] }
export type ReadResult = { found: Found[][] } | { problem: 'offline' | 'failed' };

/** The library would fetch this file from another server unless told where it is. */
const ready = prepareZXingModule({ overrides: { locateFile: () => wasm }, fireImmediately: true });
ready.catch(() => { /* reported with the first request */ });

/** Most codes hold UTF-8 without saying so, and guessing breaks short texts with accents. */
function textOf(bytes: Uint8Array, guess: string) {
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); } catch { return guess; }
}

async function read(image: ImageData, search: boolean): Promise<Found[]> {
  const results = await readBarcodes(image, {
    formats: search ? ['QRCode', 'MicroQRCode', 'RMQRCode'] : ['QRCode'],
    textMode: 'Plain', maxNumberOfSymbols: search ? 20 : 1,
    // Many phones do not read light codes on a dark background, so a new code may not rely on it.
    tryInvert: search, tryDenoise: search,
  });
  return results.filter((r) => r.isValid).map(({ text, bytes, position: p }) => ({
    text: textOf(bytes, text), corners: [p.topLeft, p.topRight, p.bottomRight, p.bottomLeft].map(({ x, y }) => ({ x, y })),
  }));
}

self.onmessage = async ({ data: { images, search } }: MessageEvent<ReadRequest>) => {
  let result: ReadResult;
  try {
    await ready;
    try {
      const found: Found[][] = [];
      for (const image of images) {
        found.push(await read(image, search));
        if (search && found.at(-1)!.length) break;
      }
      result = { found };
    } catch { result = { problem: 'failed' }; }
  } catch { result = { problem: 'offline' }; }
  self.postMessage(result);
};
