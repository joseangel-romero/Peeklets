/** What Whisper writes: pieces of words, and marks for the time, the language and the end. */
export const END = 50257, START = 50258, TRANSCRIBE = 50359, NO_SPEECH = 50362, NO_TIMES = 50363, TIMES = 50364;
/** Each mark of time is 0.02 seconds after the previous one, up to 30. */
export const LAST = TIMES + 1500;

/** Languages in the order of the model. Those that this tool offers are in `LANGUAGES`. */
const ALL = 'en zh de es ru ko fr ja pt tr pl ca nl ar sv it id hi fi vi he uk el ms cs ro da hu ta no th ur hr bg lt la mi ml cy sk te fa lv bn sr az sl kn et mk br eu is hy ne mn bs kk sq sw gl mr pa si km sn yo so af oc ka be tg sd gu am yi lo uz fo ht ps tk nn mt sa lb my bo tl mg as tt haw ln ha ba jw su'.split(' ');
export const languageToken = (code: string) => START + 1 + ALL.indexOf(code);
export const languageOf = (token: number) => ALL[token - START - 1];
export const LANGUAGE_TOKENS = ALL.map((_, i) => START + 1 + i);
export const isLanguage = (code: unknown): code is string => typeof code === 'string' && ALL.includes(code);

/** The vocabulary writes each byte as a visible letter. This is the way back. */
const BYTES = (() => {
  const visible = (b: number) => (b >= 33 && b <= 126) || (b >= 161 && b <= 172) || (b >= 174 && b <= 255);
  const map = new Map<string, number>();
  let extra = 256;
  for (let b = 0; b < 256; b++) map.set(String.fromCharCode(visible(b) ? b : extra++), b);
  return map;
})();

export class Vocabulary {
  private pieces: string[] = [];
  constructor(vocab: Record<string, number>) { for (const [piece, id] of Object.entries(vocab)) this.pieces[id] = piece; }
  decode(tokens: number[]): string {
    const bytes = tokens.filter((id) => id < END).flatMap((id) => [...(this.pieces[id] ?? '')].map((letter) => BYTES.get(letter) ?? 32));
    return new TextDecoder().decode(new Uint8Array(bytes));
  }
}

export interface Segment { start: number; end: number; text: string }

/**
 * Turns the tokens of a window into segments, in seconds from its start, and says where the next window begins.
 * If the last phrase was cut, the next window starts with it.
 */
export function toSegments(tokens: number[], length: number, decode: (tokens: number[]) => string): { segments: Segment[]; next: number } {
  const time = (token: number) => (token - TIMES) * 0.02;
  const isTime = (token: number | undefined) => token !== undefined && token >= TIMES;
  const segments: Segment[] = [];
  const push = (from: number, to: number, piece: number[]) => {
    const text = decode(piece).trim();
    if (text) segments.push({ start: Math.min(from, length), end: Math.min(to, length), text });
  };
  let start = 0, piece: number[] = [], closed = 0;
  for (const token of tokens) {
    if (!isTime(token)) { piece.push(token); continue; }
    if (piece.length) { push(start, time(token), piece); closed = time(token); piece = []; }
    start = time(token);
  }
  // Two marks at the end mean that another phrase starts there, but there was no room for it.
  const cut = isTime(tokens.at(-1)) && isTime(tokens.at(-2));
  if (piece.length) {
    if (closed > 0) return { segments, next: Math.min(closed, length) };
    push(start, length, piece);
  }
  return { segments, next: cut && closed > 0 ? Math.min(closed, length) : length };
}

/** A model that gets stuck repeats itself. */
export function repeats(tokens: number[]): boolean {
  const words = tokens.filter((token) => token < END);
  if (words.length < 24) return false;
  const seen = new Set<string>();
  for (let i = 0; i + 3 <= words.length; i++) seen.add(words.slice(i, i + 3).join());
  return seen.size / (words.length - 2) < 0.5;
}
