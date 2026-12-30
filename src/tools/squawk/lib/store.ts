import model from './model.json';

/**
 * The model is kept apart from the rest of the site, so that a new version of Peeklets does not download it again.
 * The service worker leaves it alone for the same reason (integrations/sw.js).
 */
const CACHE = `squawk-${model.folder.split('/').pop()}`;
type Part = keyof typeof model.files;
export const PARTS = Object.keys(model.files) as Part[];
/** Bytes that are downloaded the first time, without the engine. */
export const MODEL_BYTES = Object.values(model.files).reduce((sum, { size }) => sum + size, 0);

const address = (base: string, part: Part) => new URL(`${base}${model.folder}/${model.files[part].name}`, location.origin).href;
/** Private windows of some browsers have no storage. */
const openCache = () => ('caches' in globalThis ? caches.open(CACHE).catch(() => null) : Promise.resolve(null));

export async function isStored(base: string): Promise<boolean> {
  const cache = await openCache();
  if (!cache) return false;
  return (await Promise.all(PARTS.map((part) => cache.match(address(base, part))))).every(Boolean);
}
export async function forget() { if ('caches' in globalThis) await caches.delete(CACHE); }
/** Versions that are no longer used. */
export async function forgetOld() {
  if (!('caches' in globalThis)) return;
  for (const name of await caches.keys()) if (name.startsWith('squawk-') && name !== CACHE) await caches.delete(name);
}

export class DownloadError extends Error {}

/** A part of the model, from this browser or from the site. `onbytes` tells how much has arrived. */
export async function part(base: string, name: Part, onbytes: (bytes: number) => void): Promise<Uint8Array<ArrayBuffer>> {
  const { size, sha256 } = model.files[name], url = address(base, name);
  const cache = await openCache();
  const saved = await cache?.match(url);
  if (saved) {
    const bytes = new Uint8Array(await saved.arrayBuffer());
    if (bytes.length === size) { onbytes(size); return bytes; }
    await cache!.delete(url);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  try {
    const response = await fetch(url);
    if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
    const reader = response.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes.set(value, at);
      at += value.length;
      onbytes(value.length);
    }
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    if ([...digest].map((b) => b.toString(16).padStart(2, '0')).join('') !== sha256) throw new Error('Incomplete');
  } catch (error) { throw new DownloadError(String(error)); }
  // Without room to keep it, it still works this time.
  await cache?.put(url, new Response(bytes, { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {});
  return bytes;
}
