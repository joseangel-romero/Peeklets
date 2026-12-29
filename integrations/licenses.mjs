import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const json = async (path) => JSON.parse(await readFile(path, 'utf8'));

/** Writes licenses.txt with the notices of the libraries and fonts that reach the visitor. */
export default () => ({
  name: 'licenses',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const found = new Map();
      const visit = async (name) => {
        if (found.has(name)) return;
        const folder = `node_modules/${name}`;
        const info = await json(`${folder}/package.json`);
        const files = (await readdir(folder)).filter((f) => /^(licen[cs]e|notice|copying)/i.test(f)).sort();
        const texts = await Promise.all(files.map((f) => readFile(`${folder}/${f}`, 'utf8')));
        found.set(name, `${name} ${info.version} (${info.license})\n\n${texts.join('\n\n').trim() || `Licence: ${info.license}`}`);
        // Astro's own dependencies only run while building.
        if (!/^(astro$|@astrojs\/)/.test(name)) for (const dep of Object.keys(info.dependencies ?? {})) await visit(dep);
      };
      for (const name of Object.keys((await json('package.json')).dependencies)) await visit(name);
      const notices = [...found].sort(([a], [b]) => a.localeCompare(b)).map(([, text]) => text);
      // The @jsquash packages contain these libraries but not their notices.
      notices.push((await readFile(new URL('./encoders.txt', import.meta.url), 'utf8')).trim());
      await writeFile(`${fileURLToPath(dir)}licenses.txt`, `Peeklets uses the following third-party software and fonts.\n\n${notices.join(`\n\n${'-'.repeat(80)}\n\n`)}\n`);
    },
  },
});
