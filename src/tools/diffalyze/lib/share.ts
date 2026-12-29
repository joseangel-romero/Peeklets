import { DEFAULT_OPTIONS, type DiffOptions } from './diff';

export interface SharedDiff { a: string; b: string; nameA: string; nameB: string; opts: DiffOptions }

/** Chat and mail apps truncate very long links. */
export const MAX_LINK_LENGTH = 32_000;
/** Refuse to unpack absurd payloads from a hostile link. */
const MAX_UNPACKED = 20_000_000;

const PREFIX = '#d=';

async function pump(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream, limit = Infinity) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) { await reader.cancel(); throw new Error('too large'); }
    chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

/** The fragment (after #) is never sent to a server, so shared text stays between the two people. */
export async function encodeShare(diff: SharedDiff): Promise<string> {
  const { a, b, nameA, nameB, opts } = diff;
  const packed = await pump(new TextEncoder().encode(JSON.stringify([1, a, b, nameA, nameB, opts])), new CompressionStream('deflate-raw'));
  let binary = '';
  for (let i = 0; i < packed.length; i += 0x8000) binary += String.fromCharCode(...packed.subarray(i, i + 0x8000));
  return PREFIX + btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function decodeShare(hash: string): Promise<SharedDiff | null> {
  if (!hash.startsWith(PREFIX)) return null;
  const binary = atob(hash.slice(PREFIX.length).replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const json = new TextDecoder().decode(await pump(bytes, new DecompressionStream('deflate-raw'), MAX_UNPACKED));
  const [version, a, b, nameA, nameB, opts] = JSON.parse(json);
  if (version !== 1 || typeof a !== 'string' || typeof b !== 'string') throw new Error('bad link');
  return { a, b, nameA: String(nameA ?? ''), nameB: String(nameB ?? ''), opts: cleanOptions(opts) };
}

/** Options may come from a link or from storage; accept only known, well-typed values. */
export function cleanOptions(value: unknown): DiffOptions {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return {
    precision: v.precision === 'word' || v.precision === 'char' ? v.precision : DEFAULT_OPTIONS.precision,
    ignoreWhitespace: v.ignoreWhitespace === true,
    ignoreCase: v.ignoreCase === true,
    ignoreBlankLines: v.ignoreBlankLines === true,
    ignorePattern: typeof v.ignorePattern === 'string' ? v.ignorePattern : '',
  };
}
