// Next Gig offline copy (ADR 0017). Built by scripts/build.mjs for the GitHub Pages build only.
// It caches the app's own files and nothing else: no member data, no other sites.
// A new version waits until the member presses Reload in the page.
const CACHE = "next-gig-e6bb3912b736990e";
const FILES = ["./","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/apple-touch-icon.png"];
const PAGE_SHA256 = "aea7671c61e2b207404dbfa24f1b5b78e32a1d49653ecda2e8304f387a8d1360";
const READERS = {"pdf.min.mjs":"522ad2c83bc8a0010e7f0cc60d0892b77c8d2bf2c9702dc12288311d94270f42","pdf.worker.min.mjs":"b4c8353ded0d88d2e2009574a29eb4e0c3ff7e942ecdf51ef5f71566a9667f31","mammoth.browser.min.js":"766d130ab1feed41391ca340ac880f04452688d435d696859b9e2f5c8bbbc10e"};
const READER_CACHE = 'next-gig-readers';
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

// Fetch every file past the HTTP cache, and refuse to install if the page isn't the build this worker
// was made for (a stale copy from a CDN or the browser), so Reload never brings back an older app.
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const f of FILES) {
      const res = await fetch(new Request(f, { cache: 'reload' }));
      if (!res.ok) throw new Error('could not fetch ' + f);
      if (f === './' && hex(await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer())) !== PAGE_SHA256) throw new Error('page is not this build yet');
      await c.put(f, res);
    }
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('next-gig-') && k !== CACHE && k !== READER_CACHE) await caches.delete(k);
    // Keep readers whose bytes this build still uses; drop the rest.
    const rc = await caches.open(READER_CACHE);
    const want = new Set(Object.values(READERS));
    for (const r of await rc.keys()) if (!want.has(new URL(r.url).searchParams.get('sha256'))) await rc.delete(r);
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => {
  if (e.data === 'ng-update') self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // Only the app itself is served from the copy; any other page on the site goes to the network.
    const root = new URL('./', self.registration.scope).pathname;
    if (url.pathname === root || url.pathname === root + 'index.html') e.respondWith(caches.match('./', { cacheName: CACHE }).then((hit) => hit || fetch(req)));
    return;
  }
  // The resume readers are large, so they are kept only once a member has used them, under their hash.
  const name = url.pathname.includes('/vendor/') ? url.pathname.split('/').pop() : '';
  if (name && READERS[name]) {
    const key = new URL('vendor/' + name + '?sha256=' + READERS[name], self.registration.scope).href;
    e.respondWith(caches.open(READER_CACHE).then(async (rc) => {
      const hit = await rc.match(key);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) await rc.put(key, res.clone());
      return res;
    }));
    return;
  }
  // Other same-origin files the copy doesn't hold (docs, the single-file build) go to the network.
  if (!FILES.some((f) => new URL(f, self.registration.scope).pathname === url.pathname)) return;
  e.respondWith(caches.match(req, { cacheName: CACHE, ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
