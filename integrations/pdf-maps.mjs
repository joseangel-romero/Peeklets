import { cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

/** Copies the character maps that PDFs in some languages need. */
export default () => ({
  name: 'pdf-maps',
  hooks: {
    'astro:build:done': ({ dir }) => cp('node_modules/pdfjs-dist/cmaps', `${fileURLToPath(dir)}pdfjs/cmaps`, { recursive: true }),
  },
});
