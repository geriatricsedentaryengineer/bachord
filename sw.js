/* bachordview service worker — makes the app work offline after the first visit.
   Bump VERSION whenever you deploy changes so visitors get the new files. */
const VERSION = 'bachordview-v1';
const CORE = ['./', 'index.html', 'assets/app.css', 'assets/app.js', 'assets/icon.svg', 'manifest.webmanifest',
  'vendor/opensheetmusicdisplay.min.js', 'vendor/jszip.min.js', 'vendor/pdf.min.js', 'vendor/pdf.worker.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const put = res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; };
  // App shell: network first (fresh after deploys), cache when offline.
  if (req.mode === 'navigate' || /\/(index\.html|assets\/[^/]+)$/.test(url.pathname) || url.pathname.endsWith('/')) {
    e.respondWith(fetch(req).then(put).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }
  // Libraries and instrument samples: cache first (large, rarely change).
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(put)));
});
