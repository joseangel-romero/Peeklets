import { cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

/** Copies what some PDFs need: character maps, the standard fonts, and decoders for scanned pages. Each is downloaded when a PDF asks for it. */
export default () => ({
  name: 'pdf-maps',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      for (const [from, to] of [['cmaps', 'cmaps'], ['standard_fonts', 'fonts'], ['wasm', 'wasm'], ['iccs', 'iccs']]) {
        // QuickJS runs the scripts inside PDFs, which Peeklets never does.
        await cp(`node_modules/pdfjs-dist/${from}`, `${fileURLToPath(dir)}pdfjs/${to}`, { recursive: true, filter: (path) => !/quickjs/i.test(path) });
      }
    },
  },
});
