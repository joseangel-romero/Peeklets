// Offline support. The build fills in the two placeholders (see offline.mjs).
const PREFIX = 'peeklets-';
const CACHE = PREFIX + '__VERSION__';
const SECTIONS = { '__SECTIONS__': [] };
const MARK = './__kept/';

/** Stores a section and leaves a mark, so that the next version stores it too. */
async function keep(section) {
  if (!Object.hasOwn(SECTIONS, section)) return;
  const cache = await caches.open(CACHE);
  if (await cache.match(MARK + section)) return;
  // The browser may still hold the previous version of files without a hash in their name.
  await cache.addAll(SECTIONS[section].map((file) => new Request(file, { cache: file.includes('/_astro/') ? 'default' : 'reload' })));
  await cache.put(MARK + section, new Response(section));
}

async function keptBefore() {
  const found = new Set();
  for (const name of await caches.keys()) {
    if (!name.startsWith(PREFIX)) continue;
    const cache = await caches.open(name);
    for (const request of await cache.keys()) {
      if (request.url.includes('/__kept/')) found.add(await (await cache.match(request)).text());
    }
  }
  return [...found];
}

self.addEventListener('install', (e) => {
  e.waitUntil(keptBefore().then((sections) => Promise.all(sections.map(keep))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => { if (e.data?.keep) e.waitUntil(keep(e.data.keep)); });

/**
 * Isolates a page from other sites, which browsers ask for before sharing memory between cores. GitHub Pages cannot
 * send these headers. Squawk is several times faster with them, and it only loads files of this site anyway.
 */
async function isolate(answer) {
  const res = await answer;
  if (!res.ok) return res;
  const headers = new Headers(res.headers);
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  // Speech models are large, and Squawk keeps them itself.
  if (url.pathname.includes('/models/')) return;
  // Hosts vary on Origin or encoding; the stored copy is the same file either way.
  const cached = () => caches.open(CACHE).then((cache) => cache.match(request, { ignoreVary: true }));
  const store = (res) => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy))); }
    return res;
  };
  // Hashed files never change; everything else prefers the network.
  if (url.pathname.includes('/_astro/')) {
    const answer = cached().then((hit) => hit || fetch(request).then(store));
    e.respondWith(request.destination === 'worker' ? isolate(answer) : answer);
  } else {
    const answer = fetch(request).then(store).catch(async () => (await cached()) || Response.error());
    e.respondWith(request.mode === 'navigate' && url.pathname.endsWith('/squawk/') ? isolate(answer) : answer);
  }
});
