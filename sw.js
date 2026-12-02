/* Globe-Trotteur — fonctionne hors ligne (solo et entraînement) */
const CACHE = 'globe-trotteur-v1.3';
const CORE = [
  './', 'index.html', 'manifest.json', 'css/style.css',
  'data/countries.js', 'data/shapes.js', 'data/geo.js', 'data/world.js',
  'js/util.js', 'js/engine.js', 'js/board.js', 'js/net.js', 'js/train.js', 'js/survive.js', 'js/ui.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png',
];
importScripts('data/countries.js');   // liste des drapeaux à garder hors ligne
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE);
    await c.addAll(self.COUNTRIES.map(x => `flags/${x.i}.svg`));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
// réseau d'abord (pour recevoir les mises à jour), cache si hors ligne
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request);
      if (r.ok) { const c = await caches.open(CACHE); c.put(e.request, r.clone()); }
      return r;
    } catch (err) {
      return (await caches.match(e.request, { ignoreSearch: true })) || Response.error();
    }
  })());
});
