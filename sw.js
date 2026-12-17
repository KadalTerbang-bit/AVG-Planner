// Service worker: caches the whole app (incl. OCR engine + language data) for offline use.
// Bump VERSION whenever you change any file so phones/PCs pick up the update.
const VERSION = 'avgplanner-v1';
const ASSETS = [
  './', './index.html', './parser.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png',
  './vendor/tesseract.min.js', './vendor/worker.min.js',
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

// Cache-first: everything is served from the device; network only as a fallback.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).catch(() =>
      e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))
  );
});
