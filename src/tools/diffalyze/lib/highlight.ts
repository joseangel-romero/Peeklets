import hljs from 'highlight.js/lib/common';

export type LineToken = [from: number, to: number, cls: string];

/** Skip highlighting for very large inputs: the diff itself matters more. */
export const MAX_HIGHLIGHT_LENGTH = 1_000_000;

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'" };

/** Turn highlighter markup into per-line character ranges, carrying open scopes across lines. */
function markupToTokens(html: string): LineToken[][] {
  const lines: LineToken[][] = [[]];
  const scopes: string[] = [];
  let column = 0;
  for (const [part] of html.matchAll(/<span class="[^"]*">|<\/span>|&[#\w]+;|\n|[^<&\n]+/g)) {
    if (part.startsWith('<span')) scopes.push(part.slice(13, -2).split(' ')[0]);
    else if (part === '</span>') scopes.pop();
    else if (part === '\n') { lines.push([]); column = 0; }
    else {
      const length = (ENTITIES[part] ?? part).length;
      const cls = scopes.findLast((s) => s.startsWith('hljs-'));
      const line = lines[lines.length - 1];
      const last = line[line.length - 1];
      if (cls) {
        if (last && last[1] === column && last[2] === cls) last[1] += length;
        else line.push([column, column + length, cls]);
      }
      column += length;
    }
  }
  return lines;
}

const EXTENSIONS: Record<string, string> = {
  yml: 'yaml', htm: 'xml', html: 'xml', svg: 'xml', vue: 'xml', svelte: 'xml', astro: 'xml',
  mjs: 'javascript', cjs: 'javascript', mts: 'typescript', cts: 'typescript', zsh: 'bash', h: 'c', hpp: 'cpp',
};
/** Prose and logs look worse, not better, with guessed colours. */
const PLAIN = new Set(['txt', 'log', 'csv', 'tsv', 'pdf', 'docx']);

export function detectLanguage(names: string[], sample: string): string {
  for (const name of names) {
    const ext = /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase();
    if (!ext) continue;
    if (PLAIN.has(ext)) return 'plain';
    const id = EXTENSIONS[ext] ?? ext;
    if (hljs.getLanguage(id)) return id;
  }
  const guess = hljs.highlightAuto(sample.slice(0, 4000), [
    'javascript', 'typescript', 'python', 'json', 'xml', 'css', 'sql', 'java', 'go', 'rust', 'php', 'csharp', 'bash', 'yaml',
  ]);
  return guess.language && guess.relevance >= 12 ? guess.language : 'plain';
}

export function highlight(text: string, language: string): LineToken[][] {
  if (!hljs.getLanguage(language)) return [];
  const { value } = hljs.highlight(text.replace(/\r\n?/g, '\n'), { language, ignoreIllegals: true });
  return markupToTokens(value);
}
