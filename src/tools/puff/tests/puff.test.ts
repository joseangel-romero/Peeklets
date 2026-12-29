import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { avifQuality, fit, formatBytes, outputName, uniqueNames } from '../lib/formats';
import { clean, inspect } from '../lib/metadata';

const read = (name: string) => new Uint8Array(readFileSync(`public/puff/${name}`));
const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));
const u32 = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const segment = (code: number, data: number[]) => [0xff, code, (data.length + 2) >> 8, (data.length + 2) & 255, ...data];
const chunk = (type: string, data: number[]) => [...u32(data.length), ...ascii(type), ...data, 0, 0, 0, 0];
const riff = (type: string, data: number[]) => [...ascii(type), ...u32(data.length).reverse(), ...data, ...(data.length % 2 ? [0] : [])];
const webp = (...chunks: number[][]) => { const body = [...ascii('WEBP'), ...chunks.flat()]; return Uint8Array.from([...ascii('RIFF'), ...u32(body.length).reverse(), ...body]); };
const png = (...chunks: number[][]) => Uint8Array.from([0x89, ...ascii('PNG\r\n\x1a\n'), ...chunks.flat()]);
const has = (bytes: Uint8Array, text: string) => Buffer.from(bytes).includes(text);

describe('formats', () => {
  it('fits an image inside the limits without enlarging it', () => {
    expect(fit(4000, 3000, 1000, null)).toEqual({ w: 1000, h: 750 });
    expect(fit(4000, 3000, 1000, 300)).toEqual({ w: 400, h: 300 });
    expect(fit(400, 300, 1000, 1000)).toEqual({ w: 400, h: 300 });
    expect(fit(400, 300, null, null)).toEqual({ w: 400, h: 300 });
    expect(fit(10_000, 2, 100, null)).toEqual({ w: 100, h: 1 });
  });
  it('names the result after its format', () => {
    expect(outputName('photo.JPEG', 'jpeg')).toBe('photo.JPEG');
    expect(outputName('photo.png', 'jpeg')).toBe('photo.jpg');
    expect(outputName('my.trip.jpg', 'avif')).toBe('my.trip.avif');
    expect(outputName('image', 'webp')).toBe('image.webp');
  });
  it('numbers repeated names', () => {
    expect(uniqueNames(['a.jpg', 'A.jpg', 'a-2.jpg', 'a.jpg'])).toEqual(['a.jpg', 'A-2.jpg', 'a-2-2.jpg', 'a-3.jpg']);
  });
  it('maps the quality to the scale of AVIF', () => {
    expect([0, 75, 100].map(avifQuality)).toEqual([0, 50, 100]);
  });
  it('writes sizes in each language', () => {
    expect(formatBytes(4_240_000, 'en')).toBe('4.2\u00a0MB');
    expect(formatBytes(999_600, 'en')).toBe('1\u00a0MB');
    expect(formatBytes(4_240_000, 'fr')).toMatch(/^4,2\sMo$/);
    expect(formatBytes(1500, 'es')).toMatch(/^2\skB$/);
  });
});

describe('inspect', () => {
  it('finds the location and orientation of a photo', () => {
    expect(inspect(read('example-harbour.jpg'))).toEqual({ format: 'jpeg', animated: false, location: true, orientation: 6 });
    expect(inspect(read('example-poster.png'))).toEqual({ format: 'png', animated: false, location: false, orientation: 1 });
  });
  it('finds a location written as XMP', () => {
    const jpeg = Uint8Array.from([0xff, 0xd8, ...segment(0xe1, ascii('http://ns.adobe.com/xap/1.0/\0<x exif:GPSLatitude="1,2N"/>')), 0xff, 0xd9]);
    expect(inspect(jpeg).location).toBe(true);
    expect(inspect(webp(riff('VP8L', [1, 2]), riff('XMP ', ascii('exif:GPSLatitude')))).location).toBe(true);
  });
  it('recognises animations', () => {
    expect(inspect(png(chunk('IHDR', [0]), chunk('acTL', [0]))).animated).toBe(true);
    expect(inspect(webp(riff('VP8X', [2]), riff('ANIM', [0]))).animated).toBe(true);
    expect(inspect(Uint8Array.from([...u32(24), ...ascii('ftypavis\0\0\0\0avismif1')])).animated).toBe(true);
  });
  it('tells AVIF from HEIC, whatever the name of the file', () => {
    expect(inspect(Uint8Array.from([...u32(24), ...ascii('ftypmif1\0\0\0\0avifmif1')])).format).toBe('avif');
    expect(inspect(Uint8Array.from([...u32(24), ...ascii('ftypheic\0\0\0\0mif1heic')])).format).toBe('heic');
    expect(inspect(Uint8Array.from([...u32(24), ...ascii('ftypisom\0\0\0\0mp41isom')])).format).toBe(null);
    expect(inspect(Uint8Array.from(ascii('just some words here'))).format).toBe(null);
    expect(inspect(new Uint8Array()).format).toBe(null);
  });
  it('survives damaged metadata', () => {
    const jpeg = Uint8Array.from([0xff, 0xd8, ...segment(0xe1, [...ascii('Exif\0\0'), 0x4d, 0x4d, 0, 42, 0xff, 0xff, 0xff, 0xff]), 0xff, 0xd9]);
    expect(inspect(jpeg)).toMatchObject({ format: 'jpeg', location: false, orientation: 1 });
  });
});

describe('clean', () => {
  it('removes everything from a JPEG but its pixels, colours and orientation', () => {
    const photo = read('example-harbour.jpg');
    const comment = segment(0xfe, ascii('SECRET'));
    // Phones append a second picture or a video after the end mark.
    const dirty = Uint8Array.from([...photo.subarray(0, 2), ...comment, ...segment(0xed, ascii('SECRET')), ...segment(0xe2, ascii('ICC_PROFILE\0\x01\x01colours')), ...photo.subarray(2), ...ascii('SECRET')]);
    const out = clean(dirty, inspect(dirty))!;
    expect(has(out, 'SECRET')).toBe(false);
    expect(has(out, 'Puff')).toBe(false);
    expect(has(out, 'ICC_PROFILE')).toBe(true);
    expect(inspect(out)).toEqual({ format: 'jpeg', animated: false, location: false, orientation: 6 });
    const scan = (b: Uint8Array) => Buffer.from(b).subarray(Buffer.from(b).indexOf(Uint8Array.of(0xff, 0xda)));
    expect(scan(out).equals(scan(photo))).toBe(true);
  });
  it('gives up on a JPEG that is cut short', () => {
    const cut = read('example-harbour.jpg').subarray(0, 50_000);
    expect(clean(cut, inspect(cut))).toBe(null);
  });
  it('removes texts and dates from a PNG', () => {
    const dirty = png(chunk('IHDR', [1]), chunk('tEXt', ascii('SECRET')), chunk('gAMA', [2]), chunk('IDAT', [3]), chunk('tIME', [4]), chunk('prVt', ascii('SECRET')), chunk('IEND', []), ascii('SECRET'));
    expect(clean(dirty, inspect(dirty))).toEqual(png(chunk('IHDR', [1]), chunk('gAMA', [2]), chunk('IDAT', [3]), chunk('IEND', [])));
  });
  it('removes the metadata of a WebP and stops announcing it', () => {
    const header = (flags: number) => riff('VP8X', [flags, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const dirty = webp(header(0b111100), riff('ICCP', [1, 2, 3]), riff('VP8L', [4, 5]), riff('EXIF', ascii('SECRET')), riff('XMP ', ascii('SECRET')));
    expect(clean(dirty, inspect(dirty))).toEqual(webp(header(0b110000), riff('ICCP', [1, 2, 3]), riff('VP8L', [4, 5])));
  });
  it('leaves AVIF for the encoder', () => {
    const avif = Uint8Array.from([...u32(24), ...ascii('ftypavif\0\0\0\0avifmif1')]);
    expect(clean(avif, inspect(avif))).toBe(null);
  });
});
