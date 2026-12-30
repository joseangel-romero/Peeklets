export type FileProblem = 'tooLarge' | 'binary' | 'noText' | 'unreadable';

export class FileError extends Error {
  constructor(public problem: FileProblem) { super(problem); }
}

export const MAX_BYTES = 25 * 1024 * 1024;

/** Browsers freeze for seconds when a textarea holds this much, so tools show a preview instead. */
export const isLarge = (text: string) => text.length > 200_000 || (text.length > 5_000 && text.split('\n', 5_001).length > 5_000);

export interface LoadedText { text: string; name: string }

export async function readFileAsText(file: File): Promise<LoadedText> {
  if (file.size > MAX_BYTES) throw new FileError('tooLarge');
  const buffer = await file.arrayBuffer();
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext !== 'pdf' && ext !== 'docx') return { text: decode(new Uint8Array(buffer)), name: file.name };

  let text: string;
  try {
    text = ext === 'pdf' ? await readPdf(buffer) : await readDocx(buffer);
  } catch {
    throw new FileError('unreadable');
  }
  if (!text.trim()) throw new FileError('noText');
  return { text, name: file.name };
}

/** The encoding of a text file. Without a mark at the start, anything that is not UTF-8 is taken as Western European. */
export function encodingOf(bytes: Uint8Array): 'utf-8' | 'utf-16le' | 'utf-16be' | 'windows-1252' {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return 'utf-16le';
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return 'utf-16be';
  if (bytes.subarray(0, 8000).includes(0)) throw new FileError('binary');
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return 'utf-8';
  } catch {
    return 'windows-1252';
  }
}

export const decode = (bytes: Uint8Array, encoding: string = encodingOf(bytes)) => new TextDecoder(encoding).decode(bytes);

async function readDocx(arrayBuffer: ArrayBuffer): Promise<string> {
  const { default: mammoth } = await import('mammoth');
  const { value } = await mammoth.extractRawText({ arrayBuffer });
  return value.split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
}

export interface PdfLine { text: string; x: number; end: number; y: number; size: number }

/**
 * PDFs store positioned fragments, not paragraphs. Rejoin wrapped lines so that
 * re-flowed text does not show up as a change.
 */
export function joinParagraphs(lines: PdfLine[]): string[] {
  const right = Math.max(...lines.map((l) => l.end), 0);
  const left = Math.min(...lines.map((l) => l.x), right);
  const out: string[] = [];
  let prev: PdfLine | null = null;
  for (const line of lines) {
    const gap = prev ? prev.y - line.y : 0;
    const continues = prev && gap > 0 && gap < line.size * 1.7
      && Math.abs(prev.size - line.size) < 0.5
      && prev.end - left > (right - left) * 0.8
      && !/^([•▪◦–-]|\d+[.)])\s/.test(line.text);
    if (continues) out[out.length - 1] += ` ${line.text}`;
    else out.push(line.text);
    prev = line;
  }
  return out;
}

async function readPdf(data: ArrayBuffer): Promise<string> {
  const [pdfjs, { default: workerSrc }] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  const task = pdfjs.getDocument({ data, cMapUrl: `${base}pdfjs/cmaps/`, cMapPacked: true });
  const doc = await task.promise;
  const out: string[] = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      const lines: PdfLine[] = [];
      let line: PdfLine | null = null;
      for (const item of items) {
        if (!('str' in item)) continue;
        if (item.str) {
          const [, , , , x, y] = item.transform as number[];
          line ??= { text: '', x, end: x, y, size: item.height };
          line.text += item.str;
          line.size = Math.max(line.size, item.height);
          if (item.str.trim()) line.end = x + item.width;
        }
        if (item.hasEOL && line) { lines.push(line); line = null; }
      }
      if (line) lines.push(line);
      const clean = lines.map((l) => ({ ...l, text: l.text.replace(/\s+/g, ' ').trim() })).filter((l) => l.text);
      out.push(...joinParagraphs(clean));
    }
  } finally {
    await task.destroy();
  }
  return out.join('\n');
}

export function download(content: string | Blob, name: string, type = 'text/plain') {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
