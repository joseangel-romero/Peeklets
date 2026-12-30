export interface Row {
  /** Line of the file where the row starts. */
  line: number;
  cells: string[];
}
export interface Parsed {
  rows: Row[];
  /** Lines with a quote that is never closed properly. It is kept as text. */
  quotes: number[];
}

const QUOTE = 34, LF = 10, CR = 13, SPACE = 32;

/**
 * Reads a CSV without giving up on broken files. Usual readers let one stray quote swallow
 * every row after it; here the quote becomes ordinary text and the damage ends in its cell.
 */
export function parse(text: string, separator: string, limit = Infinity): Parsed {
  const rows: Row[] = [];
  const quotes: number[] = [];
  const sep = separator.charCodeAt(0);
  const end = text.length;
  let at = 0;
  let line = 1;
  let row: Row = { line, cells: [] };

  /** Reads a quoted cell that starts at `open`. Returns `null`, without moving, when it has no proper end. */
  function quoted(open: number): string | null {
    let i = open + 1, from = i, value = '', breaks = 0, stray = false;
    for (; i < end; i++) {
      const c = text.charCodeAt(i);
      if (c === QUOTE) {
        if (text.charCodeAt(i + 1) === QUOTE) { value += text.slice(from, i + 1); from = i + 2; i++; continue; }
        let next = i + 1;
        while (text.charCodeAt(next) === SPACE && sep !== SPACE) next++;
        const after = text.charCodeAt(next);
        if (next >= end || after === sep || after === LF || after === CR) {
          value += text.slice(from, i);
          at = next;
          line += breaks;
          return value;
        }
        // A quote in the middle, such as "a 5" pipe". Harmless within a line.
        if (breaks) return null;
        stray = true;
      } else if (c === LF || c === CR) {
        if (stray) return null;
        if (c === LF || text.charCodeAt(i + 1) !== LF) breaks++;
      }
    }
    return null;
  }

  while (rows.length < limit) {
    let start = at;
    while (text.charCodeAt(start) === SPACE) start++;
    let value: string | null = null;
    if (text.charCodeAt(start) === QUOTE) {
      value = quoted(start);
      if (value === null) quotes.push(line);
    }
    if (value === null) {
      start = at;
      for (; at < end; at++) {
        const c = text.charCodeAt(at);
        if (c === sep || c === LF || c === CR) break;
      }
      value = text.slice(start, at);
    }
    row.cells.push(value);
    if (at < end && text.charCodeAt(at) === sep) { at++; continue; }
    rows.push(row);
    if (at >= end) break;
    at += text.charCodeAt(at) === CR && text.charCodeAt(at + 1) === LF ? 2 : 1;
    line++;
    // The line break at the end of the file does not start another row.
    if (at >= end) break;
    row = { line, cells: [] };
  }
  return { rows, quotes };
}
