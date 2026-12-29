import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_LANG, LANGS } from '../src/site/i18n.ts';

/**
 * Writes sw.js with one list of files per language and section ("es/diffalyze"). A visitor only
 * stores the sections they open, so the cost does not grow with the number of tools.
 */
export default () => ({
  name: 'offline',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const out = fileURLToPath(dir);
      const assets = new Map();
      for (const name of await readdir(`${out}_astro`)) {
        // Large libraries and rarely used alphabets are stored on first use instead.
        // The code reader and the JPEG and WebP encoders are small enough to keep; the AVIF one is not.
        if ((await stat(`${out}_astro/${name}`)).size > (name.endsWith('.wasm') ? 1_000_000 : 250_000) || /cyrillic|greek|vietnamese/.test(name)) continue;
        assets.set(name, /\.(js|mjs|css)$/.test(name) ? await readFile(`${out}_astro/${name}`, 'utf8') : '');
      }
      /** Every asset a text mentions, directly or through another asset. */
      const collect = (text, found = new Set()) => {
        for (const [name, content] of assets) {
          if (!found.has(name) && text.includes(name)) collect(content, found.add(name));
        }
        return found;
      };

      const sections = {};
      const all = (await readdir(out, { recursive: true, withFileTypes: true })).filter((f) => f.isFile())
        .map((f) => relative(out, join(f.parentPath, f.name)).replaceAll('\\', '/'));
      const pages = all.filter((f) => /(^|\/)index\.html$/.test(f));
      const common = ['favicon.svg', 'manifest.webmanifest'];
      for (const page of pages) {
        const path = page.replace(/index\.html$/, '');
        const parts = path.split('/');
        const lang = LANGS.includes(parts[0]) ? parts.shift() : DEFAULT_LANG;
        const section = parts[0];
        const files = (sections[`${lang}/${section || 'home'}`] ??= new Set());
        files.add(`./${path}`);
        // Site files, the tool's icon and whatever it has in public/<id>/.
        for (const f of all) {
          if (common.includes(f) || (section && (f === `icons/${section}.svg` || (f.startsWith(`${section}/`) && !f.endsWith('.html'))))) files.add(`./${f}`);
        }
        for (const name of collect(await readFile(out + page, 'utf8'))) files.add(`./_astro/${name}`);
      }

      const template = await readFile(new URL('./sw.js', import.meta.url), 'utf8');
      await writeFile(`${out}sw.js`, template
        .replace("'__VERSION__'", JSON.stringify(String(Date.now())))
        .replace("{ '__SECTIONS__': [] }", JSON.stringify(sections, (_, v) => (v instanceof Set ? [...v] : v))));
    },
  },
});
