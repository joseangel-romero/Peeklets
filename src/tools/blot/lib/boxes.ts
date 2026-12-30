import type { Kind } from './detect';

/** An area to cover, in the units of its page. */
export interface Box { id: number; page: number; x: number; y: number; w: number; h: number; kind: Kind | 'manual' }
export interface Size { w: number; h: number }

/** Keeps an area inside its page, and big enough to be seen. */
export function inside<T extends { x: number; y: number; w: number; h: number }>(box: T, page: Size): T {
  const least = Math.min(page.w, page.h) / 200;
  const w = Math.min(page.w, Math.max(least, box.w)), h = Math.min(page.h, Math.max(least, box.h));
  return { ...box, w, h, x: Math.min(page.w - w, Math.max(0, box.x)), y: Math.min(page.h - h, Math.max(0, box.y)) };
}

/** Whether one area is already covered by another. */
export const covered = (box: Box, boxes: Box[]) => boxes.some((b) => b.page === box.page
  && b.x <= box.x + 0.5 && b.y <= box.y + 0.5 && b.x + b.w >= box.x + box.w - 0.5 && b.y + b.h >= box.y + box.h - 0.5);

/**
 * Widens an area until its left and right edges fall on a space between words, so that no letter is half covered.
 * The width of each letter in a PDF is only known roughly. All the measures are in pixels of the picture.
 */
export function fitToWords(picture: { data: ArrayLike<number>; width: number; height: number }, box: { x: number; y: number; w: number; h: number }, letter: number) {
  const { data, width, height } = picture;
  const top = Math.max(0, Math.floor(box.y)), bottom = Math.min(height, Math.ceil(box.y + box.h));
  const blank = (x: number) => {
    let min = 255, max = 0;
    for (let y = top; y < bottom; y++) {
      const at = (y * width + x) * 4, light = (data[at] * 2 + data[at + 1] * 5 + data[at + 2]) / 8;
      if (light < min) min = light;
      if (light > max) max = light;
    }
    return max - min < 24;
  };
  const space = Math.max(2, letter * 0.14), most = letter * 1.5;
  const walk = (from: number, by: 1 | -1) => {
    let run = 0;
    for (let x = from, gone = 0; gone <= most; x += by, gone++) {
      if (x < 0 || x >= width) return x - by * run;
      run = blank(x) ? run + 1 : 0;
      // Half of the space is covered too.
      if (run >= space) return x - by * Math.floor((run - 1) / 2);
    }
    return from + by * most;
  };
  const left = Math.max(0, walk(Math.min(width - 1, Math.floor(box.x)), -1)), right = Math.min(width, walk(Math.max(0, Math.ceil(box.x + box.w)), 1) + 1);
  return { x: left, y: box.y, w: Math.max(1, right - left), h: box.h };
}
