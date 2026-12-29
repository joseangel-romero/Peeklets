import type { Format } from './formats';

export interface Info {
  /** `null` when the file is not an image Puff can open. */
  format: Format | 'heic' | null;
  animated: boolean;
  /** The metadata says where the photo was taken. */
  location: boolean;
  /** Exif orientation, from 1 to 8. */
  orientation: number;
}

const text = (b: Uint8Array, at: number, length: number) => String.fromCharCode(...b.subarray(at, at + length));
const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);

function formatOf(b: Uint8Array): Info['format'] | 'avis' {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (text(b, 0, 8) === '\x89PNG\r\n\x1a\n') return 'png';
  if (text(b, 0, 4) === 'RIFF' && text(b, 8, 4) === 'WEBP') return 'webp';
  if (text(b, 4, 4) !== 'ftyp') return null;
  const brands = text(b, 8, Math.min(view(b).getUint32(0), 200) - 8);
  if (brands.startsWith('avis')) return 'avis';
  return brands.includes('avif') ? 'avif' : /^(hei|hev|mif1|msf1)/.test(brands) ? 'heic' : null;
}

/** A piece of a file. `whole` includes the marks around `data`. */
interface Part { type: string; data: Uint8Array; whole: Uint8Array }

/** Segments of a JPEG up to its end. Whatever follows (other pictures, a video) is left out. */
function* jpegParts(b: Uint8Array): Generator<Part> {
  let at = 2;
  while (at + 4 <= b.length) {
    if (b[at] !== 0xff) return;
    const code = b[at + 1];
    if (code === 0xff) { at++; continue; }
    if (code === 0xd9) { yield { type: 'd9', data: b.subarray(0, 0), whole: b.subarray(at, at + 2) }; return; }
    const start = at;
    at += 2 + ((b[at + 2] << 8) | b[at + 3]);
    const data = b.subarray(start + 4, at);
    // Compressed pixels follow this segment, up to the next mark that is not part of them.
    if (code === 0xda) while (at < b.length && !(b[at] === 0xff && b[at + 1] !== 0 && !(b[at + 1] >= 0xd0 && b[at + 1] <= 0xd7))) at++;
    yield { type: code.toString(16), data, whole: b.subarray(start, at) };
  }
  // Some cameras and editors leave out the end mark.
  if (b[at] === 0xff && b[at + 1] === 0xd9) yield { type: 'd9', data: b.subarray(0, 0), whole: b.subarray(at, at + 2) };
}

function* pngParts(b: Uint8Array): Generator<Part> {
  for (let at = 8; at + 12 <= b.length;) {
    const end = at + 12 + view(b).getUint32(at);
    const type = text(b, at + 4, 4);
    yield { type, data: b.subarray(at + 8, end - 4), whole: b.subarray(at, end) };
    if (type === 'IEND') return;
    at = end;
  }
}

function* webpParts(b: Uint8Array): Generator<Part> {
  const last = Math.min(b.length, 8 + view(b).getUint32(4, true));
  for (let at = 12; at + 8 <= last;) {
    const size = view(b).getUint32(at + 4, true);
    const end = at + 8 + size + (size % 2);
    yield { type: text(b, at, 4), data: b.subarray(at + 8, at + 8 + size), whole: b.subarray(at, end) };
    at = end;
  }
}

/** Reads the only two things that matter from an Exif block. */
function readExif(b: Uint8Array, found: Info) {
  const v = view(b);
  const little = v.getUint16(0) === 0x4949;
  const list = v.getUint32(4, little);
  for (let i = 0, count = v.getUint16(list, little); i < count; i++) {
    const at = list + 2 + i * 12;
    const tag = v.getUint16(at, little);
    if (tag === 0x0112) found.orientation = v.getUint16(at + 8, little) || 1;
    if (tag === 0x8825 && v.getUint16(v.getUint32(at + 8, little), little) > 0) found.location = true;
  }
}
const hasGps = (b: Uint8Array) => new TextDecoder('latin1').decode(b).includes('GPSLatitude');

/** Recognises an image by its content and looks for its location and orientation. */
export function inspect(b: Uint8Array): Info {
  const format = b.length < 16 ? null : formatOf(b);
  const found: Info = { format: format === 'avis' ? 'avif' : format, animated: format === 'avis', location: false, orientation: 1 };
  // Metadata is often damaged, and an image can be converted without it.
  const attempt = (read: () => void) => { try { read(); } catch { /* nothing to report */ } };
  attempt(() => {
    if (format === 'jpeg') {
      for (const { type, data } of jpegParts(b)) {
        if (type === 'da') break;
        if (type !== 'e1') continue;
        if (text(data, 0, 6) === 'Exif\0\0') attempt(() => readExif(data.subarray(6), found));
        else if (hasGps(data)) found.location = true;
      }
    } else if (format === 'png') {
      for (const { type, data } of pngParts(b)) {
        if (type === 'acTL') found.animated = true;
        if (type === 'eXIf') attempt(() => readExif(data, found));
        if (type === 'iTXt' && hasGps(data)) found.location = true;
      }
    } else if (format === 'webp') {
      for (const { type, data } of webpParts(b)) {
        if (type === 'ANIM') found.animated = true;
        if (type === 'EXIF') attempt(() => readExif(text(data, 0, 4) === 'Exif' ? data.subarray(6) : data, found));
        if (type === 'XMP ' && hasGps(data)) found.location = true;
      }
    }
  });
  return found;
}

// Only what is needed to show the picture with its colours. Anything unknown is dropped.
const JPEG_KEEP = /^(c.|d9|da|db|dd|ee)$/;
const PNG_KEEP = ['IHDR', 'PLTE', 'tRNS', 'cHRM', 'gAMA', 'iCCP', 'sBIT', 'sRGB', 'cICP', 'bKGD', 'pHYs', 'IDAT', 'IEND'];
const WEBP_KEEP = ['VP8X', 'VP8 ', 'VP8L', 'ALPH', 'ICCP'];

function join(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** An Exif block that holds the orientation and nothing else. */
const orientationSegment = (value: number) => Uint8Array.of(
  0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0,
  0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, value, 0, 0, 0, 0, 0, 0);

/**
 * Removes the metadata without touching the pixels. Returns `null` when that is not possible,
 * and the image has to be encoded again.
 */
export function clean(b: Uint8Array, { format, orientation, animated }: Info): Uint8Array<ArrayBuffer> | null {
  if (animated) return null;
  try {
    if (format === 'jpeg') {
      const parts = [...jpegParts(b)].filter(({ type, data }) => JPEG_KEEP.test(type)
        || (type === 'e2' && text(data, 0, 11) === 'ICC_PROFILE')
        // JFIF, unless it carries a thumbnail.
        || (type === 'e0' && text(data, 0, 4) === 'JFIF' && data.length === 14));
      if (!parts.some((p) => p.type === 'da') || parts.at(-1)!.type !== 'd9') return null;
      const jfif = parts[0].type === 'e0' ? [parts.shift()!.whole] : [];
      return join([b.subarray(0, 2), ...jfif, ...(orientation > 1 && orientation < 9 ? [orientationSegment(orientation)] : []), ...parts.map((p) => p.whole)]);
    }
    if (orientation !== 1) return null;
    if (format === 'png') {
      const parts = [...pngParts(b)].filter((p) => PNG_KEEP.includes(p.type));
      return parts.at(-1)?.type === 'IEND' ? join([b.subarray(0, 8), ...parts.map((p) => p.whole)]) : null;
    }
    if (format === 'webp') {
      const parts = [...webpParts(b)].filter((p) => WEBP_KEEP.includes(p.type));
      if (!parts.some((p) => p.type === 'VP8 ' || p.type === 'VP8L')) return null;
      const out = join([b.subarray(0, 12), ...parts.map((p) => p.whole)]);
      view(out).setUint32(4, out.length - 8, true);
      // The header announces the Exif and XMP blocks that are gone.
      if (parts[0].type === 'VP8X') out[20] &= ~0b1100;
      return out;
    }
  } catch { /* damaged: encode it again */ }
  return null;
}
