/** Writes a CSV as RFC 4180 describes. Cells that `isFormula` recognises get an apostrophe, so no spreadsheet runs them. */
export function writeCsv(rows: Iterable<string[]>, separator: string, isFormula: (cell: string) => boolean): string {
  const cell = (text: string) => {
    const safe = isFormula(text) ? `'${text}` : text;
    return safe.includes(separator) || /["\r\n]|^\s|\s$/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  const lines: string[] = [];
  for (const row of rows) {
    const line = row.map(cell).join(separator);
    // A single empty cell would look like an empty line, which many programs skip.
    lines.push(line || (row.length === 1 ? '""' : line));
  }
  return lines.join('\r\n') + '\r\n';
}
