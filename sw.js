const CACHE_NAME = 'cairn-ide-v3';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './css/variables.css',
  './css/glass-lens.css',
  './css/layout.css',
  './css/editor.css',
  './css/components.css',
  './js/app.js',
  './js/ui/extras.js',
  './css/extras.css',
  './js/lib/beautify.js',
  './js/lib/beautify-css.js',
  './js/lib/beautify-html.js',
  './assets/lib/jszip.min.js',
  './js/state.js',
  './js/core/storage.js',
  './js/core/file-manager.js',
  './js/core/folder-io.js',
  './js/core/zip-handler.js',
  './js/editor/syntax.js',
  './js/editor/highlighter.js',
  './js/editor/preview-console.js',
  './js/ui/tabs.js',
  './js/ui/lens-fx.js',
  './js/ui/mobile-bar.js',
  './js/ui/splitter.js',
  './js/ui/command-palette.js'
];

// Install: simpan aset ke cache
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch(() => {
        // Mengabaikan file opsional yang belum dibuat saat tahap awal
      });
    })
  );
  self.skipWaiting();
});

// Activate: bersihkan cache versi lama
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Fetch: jaringan dulu, cache sebagai cadangan offline
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
