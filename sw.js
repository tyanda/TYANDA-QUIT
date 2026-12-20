const CACHE_NAME = "tyanda-quit-v3";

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
                    .filter(key => key.startsWith("tyanda-quit-") && key !== CACHE_NAME)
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

    event.respondWith(
        caches.match(request).then(cachedResponse => {
            if (cachedResponse) return cachedResponse;

            return fetch(request)
                .then(networkResponse => {
                    if (networkResponse.ok) {
                        const responseCopy = networkResponse.clone();
                        caches.open(CACHE_NAME).then(cache => {
                            cache.put(request, responseCopy);
                        });
                    }

                    return networkResponse;
                })
                .catch(() => {
                    if (request.mode === "navigate") {
                        return caches.match("./index.html");
                    }

                    return Response.error();
                });
        })
    );
});
