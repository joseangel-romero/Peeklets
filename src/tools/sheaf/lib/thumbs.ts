import type { PDFDocumentProxy } from '@/lib/pdf';

/** Pages are drawn a few at a time, so that a long document does not freeze a phone. */
const AT_ONCE = 3;
let busy = 0;
const waiting: (() => void)[] = [];
async function turn() {
  if (busy >= AT_ONCE) await new Promise<void>((resolve) => waiting.push(resolve));
  busy++;
}
function done() { busy--; waiting.shift()?.(); }

/** Draws a page to fit a square of `size` pixels. The result cancels it; `ondone` tells whether it worked. */
export function draw(doc: PDFDocumentProxy, index: number, canvas: HTMLCanvasElement, size: number, ondone: (ok: boolean) => void): () => void {
  let stopped = false;
  let stop: (() => void) | undefined;
  (async () => {
    await turn();
    try {
      if (stopped) return;
      const page = await doc.getPage(index + 1);
      if (stopped) return;
      const natural = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: size / Math.max(natural.width, natural.height) });
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const task = page.render({ canvas, viewport });
      stop = () => task.cancel();
      await task.promise;
      page.cleanup();
      ondone(true);
    } catch { if (!stopped) ondone(false); } finally { done(); }
  })();
  return () => { stopped = true; stop?.(); };
}
