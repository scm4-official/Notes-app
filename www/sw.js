/* Evolve service worker — offline app shell (web/PWA only) */
const V = 'evolve-v4';
const FILES = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/util.js', 'js/icons.js', 'js/data.js', 'js/store.js', 'js/md.js', 'js/ui.js', 'js/today.js', 'js/journal.js', 'js/notes.js', 'js/grow.js', 'js/insights.js', 'js/settings.js', 'js/build.js', 'js/update.js', 'js/app.js', 'js/gsap.min.js', 'js/motion.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)).catch(() => {}); return r; }).catch(() => caches.match('index.html'))));
});
