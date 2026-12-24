const CACHE = 'celik-yol-v14-0';
const CORE = ['./','./index.html','./style.css','./js/audio.js','./js/physics.js','./js/builder.js','./js/levels.js','./js/zombies.js','./js/art.js','./js/actors.js','./js/hazards.js','./js/scenery.js','./js/weather.js','./js/bosses.js','./js/bossart.js','./js/bank.js','./js/game.js','./manifest.webmanifest','./icon.svg','./privacy.html','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png','./icons/icon-180.png'];
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const fresh = () => fetch(request).then(response => {
    if (response && response.ok) { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(request, copy)); }
    return response;
  });
  // Sayfa ve kod önce ağdan (güncel kalsın), ağ yoksa önbellekten; görseller önbellekten.
  const networkFirst = request.mode === 'navigate' || /\.(html|js|css)$/.test(new URL(request.url).pathname);
  event.respondWith(networkFirst
    ? fresh().catch(() => caches.match(request).then(c => c || caches.match('./index.html')))
    : caches.match(request).then(c => c || fresh().catch(() => caches.match('./index.html'))));
});
