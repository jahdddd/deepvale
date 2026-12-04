// Deepvale offline cache. The runtime (cdn/) never changes: cache first.
// Everything else (the game itself): network first, so updates arrive; cache when offline.
const CACHE = "deepvale-20261204210125";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
        .then(() => self.clients.claim())));
const BASE = new URL("./", self.location.href).href;
self.addEventListener("fetch", e => {
    const req = e.request;
    if (req.method !== "GET") return;
    const url = new URL(req.url);
    const keep = res => {
        if (res && res.ok) { const c = res.clone(); caches.open(CACHE).then(cc => cc.put(req, c)); }
        return res;
    };
    if (url.origin === "https://pygame-web.github.io" && url.pathname.startsWith("/cdn/")) {
        // the runtime asks pygame's server for its package list: use our own copy
        const local = BASE + url.pathname.slice(1);
        e.respondWith(caches.match(local).then(hit => hit || fetch(local).then(res => {
            if (res.ok) { const c = res.clone(); caches.open(CACHE).then(cc => cc.put(local, c)); return res; }
            return fetch(req);
        })).catch(() => fetch(req)));
        return;
    }
    if (url.origin !== location.origin) return;
    if (url.pathname.includes("/cdn/")) {
        e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(keep)));
    } else {
        // "no-cache": always ask the server, so an update shows up the next time the app opens
        e.respondWith(fetch(req, { cache: "no-cache" }).then(keep)
            .catch(() => caches.match(req, { ignoreSearch: true })));
    }
});
