import { defaultOptions as avifDefaults } from '@jsquash/avif/meta.js';
import avifWasm from '@jsquash/avif/codec/enc/avif_enc.wasm?url';
import { defaultOptions as jpegDefaults } from '@jsquash/jpeg/meta.js';
import jpegWasm from '@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm?url';
import { defaultOptions as webpDefaults } from '@jsquash/webp/meta.js';
import webpWasm from '@jsquash/webp/codec/enc/webp_enc_simd.wasm?url';
import { avifQuality, type Format } from './formats';

export type Codec = Exclude<Format, 'png'>;
interface Encoder { encode(data: Uint8Array, width: number, height: number, options: object): Uint8Array<ArrayBuffer> | null }
type Factory = (options: { noInitialRun: boolean; locateFile: () => string }) => Promise<Encoder>;

// The files are named one by one because the packages would also bring their versions with threads.
// Those need headers that GitHub Pages cannot send, and break the build of a worker.
const codecs: Record<Codec, { load: () => Promise<{ default: unknown }>; wasm: string; options: (quality: number, pixels: number) => object }> = {
  jpeg: { load: () => import('@jsquash/jpeg/codec/enc/mozjpeg_enc.js'), wasm: jpegWasm, options: (quality) => ({ ...jpegDefaults, quality }) },
  webp: { load: () => import('@jsquash/webp/codec/enc/webp_enc_simd.js'), wasm: webpWasm, options: (quality) => ({ ...webpDefaults, quality }) },
  avif: { load: () => import('@jsquash/avif/codec/enc/avif_enc.js'), wasm: avifWasm, options: (quality, pixels) => ({ ...avifDefaults, quality: avifQuality(quality), speed: avifSpeed(pixels) }) },
};

/** Large photos trade a little size for a wait that people can bear. */
const avifSpeed = (pixels: number) => (pixels > 4_000_000 ? 8 : 6);

const loaded = new Map<Codec, Promise<Encoder>>();

/** Downloads an encoder the first time its format is used. */
export function loadEncoder(codec: Codec): Promise<Encoder> {
  let encoder = loaded.get(codec);
  if (!encoder) {
    const { load, wasm } = codecs[codec];
    encoder = load().then((m) => (m.default as Factory)({ noInitialRun: true, locateFile: () => wasm }));
    loaded.set(codec, encoder);
  }
  return encoder;
}

export async function encode(codec: Codec, data: Uint8Array, w: number, h: number, quality: number): Promise<Uint8Array<ArrayBuffer>> {
  const out = (await loadEncoder(codec)).encode(data, w, h, codecs[codec].options(quality, w * h));
  if (!out) throw new Error('Encoding failed');
  return out;
}
