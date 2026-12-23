// Service worker: keeps the whole app (incl. OCR engine + language data) on the device for offline use.
// App files (index.html, parser.js, ...) are fetched fresh when online so updates arrive automatically;
// the large OCR files are served from the device cache.
// Bump VERSION whenever you change files in vendor/ or icons/.
const VERSION = 'avgplanner-v21';
const ASSETS = [
  './', './index.html', './i18n.js', './parser.js', './orderbook.js', './realized.js', './steps.js', './assist.js', './theme.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png',
  './vendor/tesseract.min.js', './vendor/worker.min.js', './vendor/exceljs.min.js',
  './vendor/core/tesseract-core-simd-lstm.wasm.js',
  './vendor/core/tesseract-core-lstm.wasm.js',
  './vendor/lang/eng.traineddata.gz'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isVendor = url.pathname.includes('/vendor/') || url.pathname.includes('/icons/');

  if (isVendor) {
    // cache-first for the big, rarely-changing files; files not precached (hand-tracking model)
    // are stored the first time they're used, so gestures also work offline afterwards
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok && url.origin === location.origin) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  // network-first for the app itself (falls back to the cached copy when offline)
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then(res => {   // always check GitHub for a newer copy
      if (res.ok && url.origin === location.origin) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
