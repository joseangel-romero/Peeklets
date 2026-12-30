import { openPdf, turnPages, type PDFDocumentLoadingTask, type PDFDocumentProxy } from '@/lib/pdf';
import { plan, type Page } from './pages';

export type Problem = 'notPdf' | 'damaged' | 'form' | 'start';
export class PdfError extends Error {
  constructor(public problem: Problem) { super(problem); }
}

export interface Source {
  id: number;
  name: string;
  size: number;
  doc: PDFDocumentProxy;
  task: PDFDocumentLoadingTask;
  password?: string;
  /** It is encrypted, even if it opens without a password. */
  locked: boolean;
  signed: boolean;
  /** Its author asked not to change or reorder it. */
  restricted: boolean;
}

/** PDF.js: PermissionFlag.MODIFY_CONTENTS and PermissionFlag.ASSEMBLE. */
const MODIFY = 0x08, ASSEMBLE = 0x400;

/**
 * Opens a PDF. `ask` is called for a password, with `true` when the previous one was wrong;
 * with `null`, the file is left out and the result is `null`.
 */
export async function openSource(id: number, file: File, ask: (wrong: boolean) => Promise<string | null>): Promise<Source | null> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  // The mark may come after some rubbish, but not much.
  if (!new TextDecoder('latin1').decode(bytes.subarray(0, 1024)).includes('%PDF-')) throw new PdfError('notPdf');
  const task = await openPdf(bytes).catch(() => { throw new PdfError('start'); });
  let password: string | undefined;
  let skipped = false;
  task.onPassword = (answer: (password: string | Error) => void, reason: number) => {
    ask(reason === 2).then((given) => {
      if (given === null) { skipped = true; answer(new Error('skipped')); } else { password = given; answer(given); }
    });
  };
  try {
    const doc = await task.promise;
    const info = (await doc.getMetadata()).info as { IsXFAPresent?: boolean; IsAcroFormPresent?: boolean; IsSignaturesPresent?: boolean; EncryptFilterName?: string | null };
    // These forms have no pages of their own: they are drawn by Adobe Reader.
    if (info.IsXFAPresent && !info.IsAcroFormPresent) throw new PdfError('form');
    const allowed = await doc.getPermissions();
    return {
      id, name: file.name, size: file.size, doc, task, password, locked: allowed !== null, signed: !!info.IsSignaturesPresent,
      restricted: allowed !== null && !allowed.has(MODIFY) && !allowed.has(ASSEMBLE),
    };
  } catch (error) {
    await task.destroy();
    if (skipped) return null;
    throw error instanceof PdfError ? error : new PdfError('damaged');
  }
}

/** The result of one protected file keeps its password. With pages from others, PDF.js leaves it open. */
export const staysLocked = (pages: Page[], sources: ReadonlyMap<number, Source>) =>
  new Set(pages.map(({ file }) => file)).size === 1 && sources.get(pages[0].file)!.locked;

/** Makes a PDF with these pages. Rejects rather than return one with something missing. */
export async function build(pages: Page[], sources: ReadonlyMap<number, Source>): Promise<Uint8Array<ArrayBuffer>> {
  const parts = plan(pages);
  const main = sources.get(parts[0].file)!;
  const infos = await Promise.all(parts.map(async ({ file, includePages, pageIndices }) => {
    const source = sources.get(file)!;
    return { document: source === main ? null : await source.doc.getData(), password: source.password ?? null, includePages, pageIndices };
  }));
  turnPages(pages.map(({ turn }) => turn));
  let bytes: Uint8Array | null;
  try { bytes = await main.doc.extractPages(infos); } finally { turnPages([]); }
  if (!bytes) throw new Error('Nothing was saved');
  // PDF.js skips what it cannot read without saying so. Opening the result is the only way to know.
  const task = await openPdf(bytes.slice(), staysLocked(pages, sources) ? { password: main.password } : {});
  try {
    const { numPages } = await task.promise;
    if (numPages !== pages.length) throw new Error(`Expected ${pages.length} pages, found ${numPages}`);
  } finally { await task.destroy(); }
  return bytes as Uint8Array<ArrayBuffer>;
}
