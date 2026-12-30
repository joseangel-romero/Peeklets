import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import model from '../src/tools/squawk/lib/model.json' with { type: 'json' };

const CACHE = 'node_modules/.cache/speech-model';
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** Downloads a file of the model once, and never accepts one that is not exactly the expected one. */
async function get({ name, sha256: expected }) {
  const path = join(CACHE, expected, basename(name));
  const saved = await readFile(path).catch(() => null);
  if (saved && sha256(saved) === expected) return path;
  let problem;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(model.source + name);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (sha256(bytes) !== expected) throw new Error('its content is not the expected one');
      await mkdir(dirname(path), { recursive: true });
      await writeFile(`${path}.part`, bytes);
      await rename(`${path}.part`, path);
      return path;
    } catch (error) { problem = error; }
  }
  throw new Error(`The speech model of Squawk could not be downloaded (${name}): ${problem.message}`);
}

/**
 * Serves the speech model from the site itself, because a page may only talk to its own origin.
 * It is too heavy for the repository, so it is downloaded while building.
 */
export default () => ({
  name: 'speech-model',
  hooks: {
    'astro:server:setup': ({ server }) => {
      server.middlewares.use(async (request, response, next) => {
        const file = Object.values(model.files).find(({ name }) => request.url?.split('?')[0].endsWith(`/${model.folder}/${name}`));
        if (!file) { next(); return; }
        try { response.end(await readFile(await get(file))); } catch (error) { next(error); }
      });
    },
    'astro:build:done': async ({ dir }) => {
      for (const file of Object.values(model.files)) await cp(await get(file), join(fileURLToPath(dir), model.folder, file.name), { recursive: true });
    },
  },
});
