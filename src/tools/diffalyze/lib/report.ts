import type { DiffResult } from './diff';
import { segments } from './segments';

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** A standalone HTML page with the full side-by-side comparison. */
export function createReport(result: DiffResult, linesA: string[], linesB: string[], nameA: string, nameB: string, lang: string): string {
  const cell = (text: string | undefined, n: number, ranges: [number, number][] | undefined, cls: string) => {
    if (text === undefined) return '<td class="n"></td><td class="x"></td>';
    const html = segments(text, [], ranges).map((s) => (s.cls ? `<b>${escapeHtml(s.text)}</b>` : escapeHtml(s.text))).join('');
    return `<td class="n">${n + 1}</td><td class="${cls}">${html}</td>`;
  };
  const rows = result.rows.map((r) => {
    const changed = r.t === 'mod' || r.t === 'del' || r.t === 'ins';
    return `<tr>${cell(linesA[r.a], r.a, r.ra, changed ? 'd' : '')}${cell(linesB[r.b], r.b, r.rb, changed ? 'i' : '')}</tr>`;
  }).join('\n');
  const title = `${escapeHtml(nameA)} → ${escapeHtml(nameB)}`;
  return `<!doctype html>
<html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title>
<style>
body{margin:24px;font:14px system-ui,sans-serif;color:#17191c;background:#fff}h1{font-size:18px}
table{width:100%;border-collapse:collapse;table-layout:fixed;font:12.5px/1.6 ui-monospace,Menlo,Consolas,monospace}
td{padding:0 8px;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}
.n{width:56px;text-align:right;color:#6b7078;user-select:none}.x{background:#f5f6f7}
.d{background:#fdeeec}.i{background:#e6f6f0}b{font-weight:inherit;border-radius:2px}.d b{background:#f9bfb8}.i b{background:#9fdec6}
</style><h1>${title}</h1><table>${rows}</table></html>`;
}
