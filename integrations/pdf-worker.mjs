/**
 * PDF.js joins and reorders pages, but cannot rotate them when it saves. This changes one line of its
 * worker, so that each page of the result adds the turn that src/lib/pdf.worker.ts receives.
 * If an update of PDF.js moves that line, the build stops here instead of saving pages the wrong way up.
 */
const LINE = 'pageDict.set("Rotate", rotate);';
const TURNED = 'pageDict.set("Rotate", (rotate + (globalThis.peekletsTurns?.[pageIndex] ?? 0)) % 360);';

export default () => ({
  name: 'pdf-worker',
  transform: {
    filter: { id: /pdfjs-dist\/build\/pdf\.worker\.mjs/ },
    handler(code) {
      if (code.split(LINE).length !== 2) throw new Error('PDF.js has changed how it saves pages. Review integrations/pdf-worker.mjs.');
      return { code: code.replace(LINE, TURNED), map: null };
    },
  },
});
