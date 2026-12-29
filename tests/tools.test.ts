import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mascotIcon, mascotSvg } from '@/site/mascots';
import { kindOf, KINDS, toolList, toolUrl } from '@/site/tools';

describe('tools', () => {
  it('has something to offer for every kind', () => {
    for (const kind of KINDS) expect(toolList.some((t) => t.accepts.includes(kind)), kind).toBe(true);
  });
  it('only offers tools that have a page', () => {
    for (const { id, ready } of toolList) {
      if (ready) expect(['.astro', '/[...page].astro', '/index.astro'].some((end) => existsSync(`src/pages/[...lang]/${id}${end}`)), id).toBe(true);
    }
  });
  it('gives every tool a mascot with the shared eyes, and a colour', () => {
    const css = readFileSync('src/site/mascots.css', 'utf8');
    for (const { id } of toolList) {
      expect(css).toContain(`[data-tool='${id}'] { --tool:`);
      expect(mascotSvg(id)).toContain('mk-pupils');
      // The security policy blocks style attributes.
      expect(mascotSvg(id)).not.toContain('style=');
      expect(mascotIcon(id)).toContain('xmlns');
    }
  });
  it('opens Diffalyze on the page that fits the file', () => {
    expect(toolUrl('diffalyze', 'es', 'image')).toBe('/es/diffalyze/images/');
    expect(toolUrl('diffalyze', 'en', 'csv')).toBe('/diffalyze/');
  });
  it('opens Quirk to read an image and to create from a link', () => {
    expect(toolUrl('quirk', 'en', 'image')).toBe('/quirk/read/');
    expect(toolUrl('quirk', 'fr', 'link')).toBe('/fr/quirk/');
  });
});

describe('kindOf', () => {
  it.each([
    ['Photo.JPG', '', 'image'], ['a.pdf', '', 'pdf'], ['a.docx', '', 'word'], ['a.csv', 'application/vnd.ms-excel', 'csv'],
    ['a.json', '', 'json'], ['note.m4a', '', 'audio'], ['a.tsx', '', 'text'], ['no-extension', 'text/plain', 'text'],
    ['a.zip', 'application/zip', null], ['csv', '', null],
  ])('%s (%s) is %s', (name, type, kind) => expect(kindOf(name, type)).toBe(kind));
});

/** What each folder may import from, besides itself. */
const LAYERS: Record<string, string[]> = { lib: [], ui: ['lib'], site: ['ui', 'lib'], home: ['site', 'ui', 'lib'], tools: ['site', 'ui', 'lib'] };

it('keeps every folder within its layer, and tools independent of each other', () => {
  for (const [layer, allowed] of Object.entries(LAYERS)) {
    for (const file of readdirSync(`src/${layer}`, { recursive: true, encoding: 'utf8' }).filter((f) => /\.(ts|svelte|astro)$/.test(f))) {
      const path = `src/${layer}/${file}`;
      for (const [, target] of readFileSync(path, 'utf8').matchAll(/(?:from|import)\s*\(?\s*'((?:@|\.)[^']*)'/g)) {
        if (target.startsWith('@') && !target.startsWith('@/')) continue;
        const [, to, tool] = (target.startsWith('@/') ? `src/${target.slice(2)}` : join(dirname(path), target)).split('/');
        const own = to === layer && (layer !== 'tools' || tool === file.split('/')[0]);
        expect(own || allowed.includes(to), `${path} imports ${target}`).toBe(true);
      }
    }
  }
});
