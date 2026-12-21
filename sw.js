const CACHE_NAME = "tyanda-quit-v8";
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

    const responsePromise = (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedResponse = await cache.match(request);
        if (cachedResponse) return { response: cachedResponse, cacheResponse: false };

        try {
            const networkResponse = await fetch(request);
            return {
                response: networkResponse,
                cacheResponse: networkResponse.ok
            };
        } catch {
            if (request.mode === "navigate") {
                return {
                    response: (await cache.match("./index.html")) || Response.error(),
                    cacheResponse: false
                };
            }
            return { response: Response.error(), cacheResponse: false };
        }
    })();

    event.respondWith(responsePromise.then(result => result.response));

    // Register lifetime work synchronously during the fetch event dispatch.
    event.waitUntil(
        responsePromise.then(async result => {
            if (!result.cacheResponse) return;
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, result.response.clone());
        }).catch(error => {
            console.warn("TYANDA QUIT: не удалось обновить offline-кэш.", error);
        })
    );
});
