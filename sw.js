const CACHE_NAME = "tyanda-quit-v7";
const CACHE_PREFIX = "tyanda-quit-";

const APP_SHELL = [
    "./",
    "./index.html",
    "./manifest.webmanifest",
    "./icon.svg",
    "./css/tokens.css",
    "./css/layout.css",
    "./css/components.css",
    "./js/app.js",
    "./js/storage.js",
    "./js/timer.js",
    "./js/progress.js",
    "./js/journal.js",
    "./js/backup.js",
    "./js/sos.js"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {
    const request = event.request;
    if (request.method !== "GET") return;

    const requestUrl = new URL(request.url);
    if (requestUrl.origin !== self.location.origin) return;

    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedResponse = await cache.match(request);
        if (cachedResponse) return cachedResponse;

        try {
            const networkResponse = await fetch(request);
            if (networkResponse.ok) {
                // Keep the cache write alive for the lifetime of this fetch event.
                event.waitUntil(cache.put(request, networkResponse.clone()));
            }
            return networkResponse;
        } catch {
            if (request.mode === "navigate") {
                return (await cache.match("./index.html")) || Response.error();
            }
            return Response.error();
        }
    })());
});
