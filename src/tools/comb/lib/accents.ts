/** What Windows-1252 shows for each byte from 0x80, with the way back. */
const BYTES = new Map<string, number>();
{
  const decoder = new TextDecoder('windows-1252');
  for (let byte = 0x80; byte <= 0xff; byte++) {
    BYTES.set(String.fromCharCode(byte), byte);
    BYTES.set(decoder.decode(new Uint8Array([byte])), byte);
  }
}
const NEXT = `[${[...BYTES].filter(([, byte]) => byte < 0xc0).map(([char]) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`).join('')}]`;
/**
 * UTF-8 read as Windows-1252: Latin letters, punctuation, emoji, and Greek or Cyrillic.
 * Other combinations also appear in good text, such as the end of “CAFÉ”, so they are left alone.
 */
const BROKEN = new RegExp(`(?:[ÂÃÄÅ]${NEXT})+|(?:[âï]${NEXT}{2})+|(?:ð${NEXT}{3})+|(?:[ÎÏÐÑ]${NEXT}){2,}`, 'g');
const strict = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

/** Turns “MÃ¡laga” back into “Málaga”. Returns the same text when there is nothing to repair. */
export function repairAccents(text: string): string {
  // Some files went through this more than once.
  for (let round = 0; round < 3; round++) {
    const next = text.replace(BROKEN, (part) => {
      try { return strict.decode(Uint8Array.from(part, (char) => BYTES.get(char)!)); } catch { return part; }
    });
    if (next === text) break;
    text = next;
  }
  return text;
}

/** Characters that were already lost when the file was saved. */
export const isLost = (text: string) => text.includes('\ufffd') || text.includes('ï¿½');
