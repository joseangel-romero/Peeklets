export const FORMATS = ['jpeg', 'png', 'webp', 'avif'] as const;
export type Format = (typeof FORMATS)[number];

export const FORMAT_NAMES: Record<Format, string> = { jpeg: 'JPEG', png: 'PNG', webp: 'WebP', avif: 'AVIF' };
const EXTENSIONS: Record<Format, RegExp> = { jpeg: /^jpe?g$/i, png: /^png$/i, webp: /^webp$/i, avif: /^avif$/i };

/** Most pixels an image may have. More would not fit in the memory of many devices. */
export const MAX_PIXELS = 64_000_000;

/** Largest size that fits the limits and keeps the proportions. An image is never enlarged. */
export function fit(w: number, h: number, maxW: number | null, maxH: number | null) {
  const scale = Math.min(1, (maxW || Infinity) / w, (maxH || Infinity) / h);
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}

/** AVIF looks as good as JPEG and WebP at lower numbers: 75 on the slider is 50 for its encoder. */
export const avifQuality = (quality: number) => Math.round(quality <= 75 ? (quality * 2) / 3 : 50 + (quality - 75) * 2);

/** Name for the result. An extension that already suits the format is kept as it is. */
export function outputName(name: string, format: Format): string {
  const dot = name.lastIndexOf('.');
  if (dot > 0 && EXTENSIONS[format].test(name.slice(dot + 1))) return name;
  return `${dot > 0 ? name.slice(0, dot) : name}.${format === 'jpeg' ? 'jpg' : format}`;
}

/** Numbers repeated names, which would replace each other in a ZIP file or folder. */
export function uniqueNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const dot = name.lastIndexOf('.');
    let free = name;
    for (let n = 2; used.has(free.toLowerCase()); n++) free = `${name.slice(0, dot)}-${n}${name.slice(dot)}`;
    used.add(free.toLowerCase());
    return free;
  });
}

/** File size in the units of each language, such as 4.2 MB or 4,2 Mo. */
export function formatBytes(bytes: number, lang: string): string {
  const [value, unit] = bytes < 1000 ? [bytes, 'byte'] : bytes < 999_500 ? [bytes / 1000, 'kilobyte'] : [bytes / 1e6, 'megabyte'];
  // The number and its unit stay on the same line.
  return value.toLocaleString(lang, { style: 'unit', unit, unitDisplay: unit === 'byte' ? 'long' : 'short', maximumFractionDigits: unit === 'megabyte' ? 1 : 0 }).replace(' ', '\u00a0');
}
