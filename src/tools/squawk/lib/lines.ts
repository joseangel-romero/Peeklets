/** A phrase with its time, in seconds. Never modified: each change makes another one. */
export interface Line { id: number; start: number; end: number; text: string }

/** Cuts a line in two. The time is shared out by the length of each part. */
export function cut(lines: Line[], id: number, at: number, newId: number): Line[] {
  return lines.flatMap((line) => {
    if (line.id !== id) return [line];
    const middle = line.start + (line.end - line.start) * (line.text.length ? at / line.text.length : 0);
    return [{ ...line, end: middle, text: line.text.slice(0, at).trimEnd() }, { ...line, id: newId, start: middle, text: line.text.slice(at).trimStart() }];
  });
}
/** Joins a line to the one before. */
export function join(lines: Line[], id: number): Line[] {
  const at = lines.findIndex((line) => line.id === id);
  if (at < 1) return lines;
  const [a, b] = [lines[at - 1], lines[at]];
  return [...lines.slice(0, at - 1), { ...a, end: Math.max(a.end, b.end), text: [a.text.trim(), b.text.trim()].filter(Boolean).join(' ') }, ...lines.slice(at + 1)];
}

/** 1:02 or 1:01:02 */
export function clock(seconds: number, long = false): string {
  const s = Math.floor(seconds), h = Math.floor(s / 3600);
  const rest = `${String(Math.floor(s / 60) % 60).padStart(h || long ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
  return h || long ? `${h}:${rest}` : rest;
}
function stamp(seconds: number, mark: ',' | '.'): string {
  const ms = Math.round(seconds * 1000), pad = (n: number, size = 2) => String(n).padStart(size, '0');
  return `${pad(Math.floor(ms / 3_600_000))}:${pad(Math.floor(ms / 60_000) % 60)}:${pad(Math.floor(ms / 1000) % 60)}${mark}${pad(ms % 1000, 3)}`;
}

const filled = (lines: Line[]) => lines.map((line) => ({ ...line, text: line.text.replace(/\s+/g, ' ').trim() })).filter(({ text }) => text);

/** Running text, with a new paragraph where the voice stops for a while. */
export function toText(lines: Line[]): string {
  let out = '', end = 0;
  for (const line of filled(lines)) {
    if (out) out += line.start - end > 1.5 ? '\n\n' : ' ';
    out += line.text;
    end = line.end;
  }
  return out ? `${out}\n` : '';
}
export function toTimedText(lines: Line[]): string {
  const long = (lines.at(-1)?.end ?? 0) >= 3600;
  return filled(lines).map(({ start, text }) => `[${clock(start, long)}] ${text}\n`).join('');
}

/** What fits on a screen: two rows of 42 letters. */
const ROW = 42;
function rows(text: string): string[] {
  const out: string[] = [];
  for (const word of text.split(' ')) {
    if (out.length && out.at(-1)!.length + 1 + word.length <= ROW) out[out.length - 1] += ` ${word}`;
    else out.push(word);
  }
  return out;
}
interface Caption { start: number; end: number; rows: string[] }
export function captions(lines: Line[]): Caption[] {
  return filled(lines).flatMap(({ start, end, text }) => {
    const all = rows(text), screens: string[][] = [];
    for (let i = 0; i < all.length; i += 2) screens.push(all.slice(i, i + 2));
    const total = screens.reduce((sum, screen) => sum + screen.join(' ').length, 0);
    let at = start;
    return screens.map((screen) => {
      const from = at;
      at += ((end - start) * screen.join(' ').length) / total;
      return { start: from, end: at, rows: screen };
    });
  });
}
export const toSrt = (lines: Line[]) => captions(lines).map(({ start, end, rows }, i) => `${i + 1}\n${stamp(start, ',')} --> ${stamp(end, ',')}\n${rows.join('\n')}\n`).join('\n');
/** In WebVTT, these letters mean something else. */
const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export const toVtt = (lines: Line[]) => `WEBVTT\n\n${captions(lines).map(({ start, end, rows }) => `${stamp(start, '.')} --> ${stamp(end, '.')}\n${rows.map(escape).join('\n')}\n`).join('\n')}`;
