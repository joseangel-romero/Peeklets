import type { PDFDocumentLoadingTask } from 'pdfjs-dist';

export type { PDFDocumentLoadingTask, PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

let port: Worker | null = null;
let ready: ReturnType<typeof start> | null = null;

async function start() {
  const pdfjs = await import('pdfjs-dist');
  port = new Worker(new URL('./pdf.worker.ts', import.meta.url), { type: 'module' });
  // Without a connection, the first use cannot download the reader.
  await new Promise<void>((resolve, reject) => {
    port!.addEventListener('message', () => resolve(), { once: true });
    port!.addEventListener('error', () => reject(new Error('The PDF reader could not start')), { once: true });
  });
  return { pdfjs, worker: pdfjs.PDFWorker.create({ port }) };
}

/**
 * Starts reading a PDF. The reader is large, so it is only downloaded now. Destroy the task to free its memory.
 * The bytes are handed over: pass a copy to keep them.
 */
export async function openPdf(data: Uint8Array, options: { password?: string } = {}): Promise<PDFDocumentLoadingTask> {
  try { ready ??= start(); const { pdfjs, worker } = await ready;
    const base = `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}pdfjs/`;
    return pdfjs.getDocument({ data, worker, cMapUrl: `${base}cmaps/`, cMapPacked: true, standardFontDataUrl: `${base}fonts/`, wasmUrl: `${base}wasm/`, iccUrl: `${base}iccs/`, ...options });
  } catch (e) { port?.terminate(); ready = port = null; throw e; }
}

/** Degrees that each page of the next document to be saved turns, besides its own rotation. */
export function turnPages(turns: number[]) { port?.postMessage({ turns }); }
