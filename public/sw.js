const CACHE_NAME = 'pixel-star-v1';
const ASSETS = [
    '/',
    '/index.html',
    '/index.css',
    '/manifest.json',
    '/icon-192.png',
    '/icon-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            // Basic pre-caching
            return cache.addAll(ASSETS).catch((error) => {
                console.error('Failed to cache assets:', error);
            });
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    // Network-first strategy for most things (safer for game state/updates), 
    // falling back to cache if offline.

    // Exclude external resources (like CDNs) from aggressive caching if desired, 
    // or cache them too. For PWA installability, we mainly need the start_url to reply 200.

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                // Optional: Cache successful network requests dynamically?
                // For this simple implementation, we stick to network-first.
                return response;
            })
            .catch(() => {
                return caches.match(event.request);
            })
    );
});
