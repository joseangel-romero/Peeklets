import { encode } from 'uqr';

export interface Logo { url: string; picture: CanvasImageSource; w: number; h: number }
export interface Look { dark: string; light: string; logo: Logo | null }
export interface Code { size: number; rows: boolean[][] }

/** Empty modules around the code. Readers need four of them to tell it from what is next to it. */
const MARGIN = 4;

/** Makes the code. Returns `null` when the text does not fit in the largest one. */
export function makeCode(text: string, logo: boolean): Code | null {
  try {
    // A logo hides part of the code, so it needs the strongest correction. Halves of a broken emoji cannot be encoded.
    const { size, data } = encode(text.replace(/\p{Surrogate}/gu, ''), { ecc: logo ? 'H' : 'M', boostEcc: true, border: 0 });
    return { size, rows: data };
  } catch { return null; }
}

/** Side, in modules, of the clear square for the logo. Odd, like the code, so that it is centred. */
export const logoSide = (size: number) => { const side = Math.round(size * 0.24); return side % 2 ? side : side - 1; };
export const fullSize = (code: Code) => code.size + MARGIN * 2;

/** Runs of dark modules, as [x, y, length] with the margin included. */
function runs({ size, rows }: Code, logo: boolean): [number, number, number][] {
  const side = logo ? logoSide(size) : 0;
  const from = (size - side) / 2;
  const hidden = (x: number, y: number) => side > 0 && x >= from && x < from + side && y >= from && y < from + side;
  const out: [number, number, number][] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < size; x++) {
      const start = x;
      while (x < size && row[x] && !hidden(x, y)) x++;
      if (x > start) out.push([start + MARGIN, y + MARGIN, x - start]);
    }
  });
  return out;
}

/** Where the logo goes, in modules: as large as fits in its square, with some air around. */
function logoBox({ size }: Code, { w, h }: Logo) {
  const room = logoSide(size) - 1;
  const scale = room / Math.max(w, h);
  const middle = size / 2 + MARGIN;
  return { x: middle - (w * scale) / 2, y: middle - (h * scale) / 2, w: w * scale, h: h * scale };
}

export function toSvg(code: Code, { dark, light, logo }: Look): string {
  const full = fullSize(code);
  const path = runs(code, !!logo).map(([x, y, n]) => `M${x} ${y}h${n}v1h-${n}z`).join('');
  const box = logo && logoBox(code, logo);
  const n = (value: number) => Number(value.toFixed(3));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${full * 10}" height="${full * 10}" viewBox="0 0 ${full} ${full}">`
    + `<path fill="${light}" d="M0 0h${full}v${full}H0z"/><path fill="${dark}" shape-rendering="crispEdges" d="${path}"/>`
    + (box ? `<image href="${logo.url}" x="${n(box.x)}" y="${n(box.y)}" width="${n(box.w)}" height="${n(box.h)}"/>` : '')
    + '</svg>';
}

/** Paints the code with whole pixels for each module, so its edges stay sharp. */
export function toCanvas(code: Code, { dark, light, logo }: Look, scale: number): OffscreenCanvas {
  const full = fullSize(code);
  const canvas = new OffscreenCanvas(full * scale, full * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(scale, scale);
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, full, full);
  ctx.fillStyle = dark;
  for (const [x, y, n] of runs(code, !!logo)) ctx.fillRect(x, y, n, 1);
  if (logo) { const box = logoBox(code, logo); ctx.drawImage(logo.picture, box.x, box.y, box.w, box.h); }
  return canvas;
}

/** Contrast between two colours, from 1 to 21. Negative when the code would be lighter than its background. */
export function contrast(dark: string, light: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
  };
  const [d, l] = [luminance(dark), luminance(light)];
  return d <= l ? l / d : -d / l;
}
