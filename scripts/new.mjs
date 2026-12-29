// npm run new <id>: adds a tool from the template. The id must exist in src/site/tools.ts.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { tools } from '../src/site/tools.ts';

const id = process.argv[2];
const fail = (message) => { console.error(message); process.exit(1); };
if (!id || !Object.hasOwn(tools, id)) fail(`Use: npm run new <id>\nIds: ${Object.keys(tools).filter((t) => !tools[t].ready).join(', ')}`);

const files = { 'Tool.svelte': `src/tools/${id}/Tool.svelte`, 'page.astro': `src/pages/[...lang]/${id}.astro` };
if (existsSync(`src/tools/${id}`)) fail(`src/tools/${id} already exists`);
for (const [from, to] of Object.entries(files)) {
  await mkdir(dirname(to), { recursive: true });
  await writeFile(to, (await readFile(`templates/tool/${from}`, 'utf8')).replaceAll('__ID__', id));
  console.log(to);
}
console.log(`\nBrief: docs/tools/${id}.md\nTo launch it, set "ready: true" in src/site/tools.ts.`);
