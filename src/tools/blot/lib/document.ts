import { openPdf, type PDFDocumentProxy, type PDFPageProxy } from '@/lib/pdf';
import { fitToWords, type Box, type Size } from './boxes';
import { detect, type Finding, type Kind } from './detect';
import { pdfOfPictures, type Picture } from './pdf-of-pictures';

export type Problem = 'picture' | 'pictureSize' | 'pdf' | 'pages' | 'start';
export class OpenError extends Error {
  constructor(public problem: Problem) { super(problem); }
}
export const MAX_PIXELS = 40_000_000;
export const MAX_PAGES = 100;

/** A picture, or the pages of a PDF, ready to be drawn. */
export interface Doc {
  type: 'image' | 'pdf';
  name: string;
  pages: Size[];
  /** Draws a page. `scale` is the pixels for each unit of the page. */
  draw(page: number, canvas: HTMLCanvasElement, scale: number): Promise<void>;
  /** Areas with personal data. With `term`, only those with that text. */
  find(term?: string, onpage?: (n: number) => void): Promise<Omit<Box, 'id'>[]>;
  /** Whether some page has text that can be searched. */
  text: boolean;
  /** Pages without text, such as scans, where nothing can be found. */
  silent: number;
  save(boxes: Box[], onpage: (n: number) => void): Promise<Blob>;
  close(): void;
}

const toBlob = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob>((resolve, reject) => {
  canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be saved'))), type, 0.92);
});
/** The covers grow to whole pixels, so that their edges are not see-through. */
function paint(canvas: HTMLCanvasElement, boxes: Box[], scale: number) {
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  for (const { x, y, w, h } of boxes) {
    const [left, top] = [Math.floor(x * scale), Math.floor(y * scale)];
    ctx.fillRect(left, top, Math.ceil((x + w) * scale) - left, Math.ceil((y + h) * scale) - top);
  }
}

export async function openPicture(file: File): Promise<Doc> {
  const bitmap = await createImageBitmap(file).catch(() => { throw new OpenError('picture'); });
  const { width: w, height: h } = bitmap;
  if (w * h > MAX_PIXELS) { bitmap.close(); throw new OpenError('pictureSize'); }
  const draw = async (_: number, canvas: HTMLCanvasElement, scale: number) => {
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  };
  return {
    type: 'image', name: file.name, pages: [{ w, h }], text: false, silent: 1, draw,
    find: async () => [],
    async save(boxes) {
      const canvas = document.createElement('canvas');
      await draw(0, canvas, 1);
      paint(canvas, boxes, 1);
      return toBlob(canvas, file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png');
    },
    close: () => bitmap.close(),
  };
}

/** A piece of text, with where it is drawn. */
interface Run { start: number; text: string; font: string; x: number; y: number; dx: number; dy: number; width: number; size: number; whole: boolean }

async function readPage(page: PDFPageProxy): Promise<{ text: string; runs: Run[] }> {
  const { items, styles } = await page.getTextContent();
  const runs: Run[] = [];
  let text = '';
  for (const item of items) {
    if (!('str' in item)) continue;
    if (item.str) {
      const [a, b, , , x, y] = item.transform as number[];
      const length = Math.hypot(a, b) || 1;
      const last = runs.at(-1);
      // Some programs leave the space out and only move the pen.
      if (last && text && !/\s$/.test(text) && Math.abs(last.y - y) < item.height * 0.5 && x - (last.x + last.width) > item.height * 0.2) text += ' ';
      runs.push({
        start: text.length, text: item.str, font: styles[item.fontName]?.fontFamily ?? 'sans-serif', x, y, dx: a / length, dy: b / length, width: item.width, size: item.height || length,
        whole: item.dir !== 'ltr' || !!styles[item.fontName]?.vertical,
      });
      text += item.str;
    }
    if (item.hasEOL) text += '\n';
  }
  // What was written in the fields of a form is not part of the text.
  for (const note of await page.getAnnotations()) {
    const value = [note.fieldValue].flat().filter((v) => typeof v === 'string').join(' ');
    if (note.subtype !== 'Widget' || !value.trim() || note.fieldType === 'Btn') continue;
    const [x, y, right, top] = note.rect as number[];
    text += '\n';
    runs.push({ start: text.length, text: value, font: 'sans-serif', x, y: y + (top - y) * 0.22, dx: 1, dy: 0, width: right - x, size: top - y, whole: true });
    text += `${value}\n`;
  }
  return { text, runs };
}

let ruler: CanvasRenderingContext2D | null = null;
function measure(text: string, font: string): number {
  ruler ??= document.createElement('canvas').getContext('2d')!;
  ruler.font = `100px ${font}`;
  return ruler.measureText(text).width;
}

/** The areas that a finding takes on its page: one for each piece of text it touches. */
function areas(finding: Finding, runs: Run[], page: PDFPageProxy): { x: number; y: number; w: number; h: number; level: boolean; size: number }[] {
  const viewport = page.getViewport({ scale: 1 });
  return runs.flatMap((run) => {
    const from = Math.max(0, finding.start - run.start), to = Math.min(run.text.length, finding.end - run.start);
    if (from >= to || !run.text.slice(from, to).trim()) return [];
    const all = measure(run.text, run.font) || 1;
    const start = run.whole ? 0 : (measure(run.text.slice(0, from), run.font) / all) * run.width;
    const end = run.whole ? run.width : (measure(run.text.slice(0, to), run.font) / all) * run.width;
    const corners = [[start, -0.28], [end, -0.28], [start, 1], [end, 1]].map(([along, up]) => {
      const rise = up * run.size;
      return viewport.convertToViewportPoint(run.x + run.dx * along - run.dy * rise, run.y + run.dy * along + run.dx * rise) as number[];
    });
    const xs = corners.map(([x]) => x), ys = corners.map(([, y]) => y);
    const [x, y] = [Math.min(...xs), Math.min(...ys)];
    const direction = viewport.convertToViewportPoint(run.x + run.dx, run.y + run.dy) as number[], origin = viewport.convertToViewportPoint(run.x, run.y) as number[];
    return [{ x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, level: !run.whole && Math.abs(direction[1] - origin[1]) < 0.01, size: run.size }];
  });
}

/** `ask` works as in Sheaf: it is called for a password, and `null` gives up. */
export async function openPages(file: File, ask: (wrong: boolean) => Promise<string | null>): Promise<Doc | null> {
  const task = await openPdf(new Uint8Array(await file.arrayBuffer())).catch(() => { throw new OpenError('start'); });
  let skipped = false;
  task.onPassword = (answer: (password: string | Error) => void, reason: number) => {
    ask(reason === 2).then((given) => { skipped = given === null; answer(given ?? new Error('skipped')); });
  };
  let doc: PDFDocumentProxy;
  const pages: PDFPageProxy[] = [];
  const texts: Awaited<ReturnType<typeof readPage>>[] = [];
  try {
    doc = await task.promise;
    if (doc.numPages > MAX_PAGES) throw new OpenError('pages');
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      pages.push(page);
      texts.push(await readPage(page));
    }
  } catch (error) {
    await task.destroy();
    if (skipped) return null;
    throw error instanceof OpenError ? error : new OpenError('pdf');
  }
  const sizes = pages.map((page) => { const { width, height } = page.getViewport({ scale: 1 }); return { w: width, h: height }; });

  const draw = async (n: number, canvas: HTMLCanvasElement, scale: number) => {
    const viewport = pages[n].getViewport({ scale });
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    await pages[n].render({ canvas, viewport }).promise;
  };
  return {
    type: 'pdf', name: file.name, pages: sizes, draw,
    text: texts.some(({ text }) => text.trim()),
    silent: texts.filter(({ text }) => !text.trim()).length,
    async find(term, onpage) {
      // Every page is read together, so that a name recognised on the first one is hidden on the rest.
      const starts: number[] = [];
      let all = '';
      for (const { text } of texts) { starts.push(all.length); all += `${text}\n`; }
      const findings = detect(all, term ? [term] : []).filter((f) => !term || f.kind === 'custom' || f.text.toLowerCase().includes(term.trim().toLowerCase()));
      const out: Omit<Box, 'id'>[] = [];
      for (const [n, { runs }] of texts.entries()) {
        const spots = findings.filter((f) => f.end > starts[n] && f.start < starts[n] + texts[n].text.length)
          .flatMap((f) => areas({ ...f, start: f.start - starts[n], end: f.end - starts[n] }, runs, pages[n]).map((area) => ({ ...area, kind: f.kind as Kind })));
        if (!spots.length) continue;
        onpage?.(n);
        const scale = Math.min(2, 2400 / Math.max(sizes[n].w, sizes[n].h));
        const canvas = document.createElement('canvas');
        await draw(n, canvas, scale);
        const picture = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
        canvas.width = 0;
        for (const { kind, level, size, ...spot } of spots) {
          const pixels = { x: spot.x * scale, y: spot.y * scale, w: spot.w * scale, h: spot.h * scale };
          const { x, y, w, h } = level ? fitToWords(picture, pixels, size * scale) : pixels;
          out.push({ page: n, kind, x: x / scale, y: y / scale, w: w / scale, h: h / scale });
        }
      }
      return out;
    },
    async save(boxes, onpage) {
      const pictures: Picture[] = [];
      for (const [n, { w, h }] of sizes.entries()) {
        onpage(n);
        // 200 points per inch, unless the page is huge.
        const scale = Math.min(200 / 72, 3600 / Math.max(w, h));
        const canvas = document.createElement('canvas');
        await draw(n, canvas, scale);
        paint(canvas, boxes.filter((box) => box.page === n), scale);
        const { width, height } = canvas;
        const jpeg = new Uint8Array(await (await toBlob(canvas, 'image/jpeg')).arrayBuffer());
        // Safari keeps the memory of a canvas until it has no size.
        canvas.width = 0;
        pictures.push({ jpeg, width, height, w, h });
      }
      return pdfOfPictures(pictures);
    },
    close: () => { task.destroy(); },
  };
}
