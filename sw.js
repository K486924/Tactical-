/* Tactical Ops — lightweight PWA service worker */
const CACHE_NAME = 'tactical-ops-shell-v1';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './tactical-ops-icon.svg'
];
const CORE_LIBRARIES = [
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        await cache.addAll(APP_SHELL);
        // Pre-cache the game's runtime libraries when their CDN permits CORS.
        await Promise.all(CORE_LIBRARIES.map(async url => {
          try {
            const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
            if (response.ok && response.type !== 'opaque') await cache.put(url, response);
          } catch (error) {
            // The app shell can still install; the library can be cached on first online use.
          }
        }));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('tactical-ops-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request) || await cache.match('./index.html');
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) cache.put(request, response.clone());
  return response;
}

async function cdnCache(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  // Only store successful CORS-readable CDN responses, never opaque/error responses.
  if (response && response.ok && response.type !== 'opaque') {
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);

  if (url.origin === scope.origin) {
    if (request.mode === 'navigate') {
      event.respondWith(networkFirst(request));
      return;
    }
    event.respondWith(cacheFirst(request));
    return;
  }

  // Cache the game's two version-pinned runtime libraries for repeat/offline launches.
  if (url.hostname === 'cdnjs.cloudflare.com' || url.hostname === 'unpkg.com') {
    event.respondWith(cdnCache(request));
  }
});
