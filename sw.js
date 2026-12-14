// Next Gig offline copy (ADR 0017). Built by scripts/build.mjs for the GitHub Pages build only.
// It caches the app's own files and nothing else: no member data, no other sites.
// A new version waits until the member presses Reload in the page.
const CACHE = "next-gig-67b5c6e90f325e20";
const FILES = ["./","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/apple-touch-icon.png"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('next-gig-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => {
  if (e.data === 'ng-update') self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // Only the app itself is served from the copy; any other page on the site goes to the network.
    const root = new URL('./', self.registration.scope).pathname;
    const path = new URL(req.url).pathname;
    if (path === root || path === root + 'index.html') e.respondWith(caches.match('./', { cacheName: CACHE }).then((hit) => hit || fetch(req)));
    return;
  }
  // Other same-origin files the copy doesn't hold (docs, the single-file build) also go to the network.
  if (!FILES.some((f) => new URL(f, self.registration.scope).pathname === new URL(req.url).pathname) && !new URL(req.url).pathname.includes('/vendor/')) return;
  // The resume readers are large, so they are kept only once a member has used them.
  const keep = new URL(req.url).pathname.includes('/vendor/');
  e.respondWith(caches.match(req, { cacheName: CACHE, ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
    if (keep && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
