// Offline cache: serves the saved copy at once and refreshes it in the background,
// so the app opens with no connection once it has been opened once.
const CACHE = "creature-workshop-1";
const FILES = ["./", "manifest.webmanifest", "icon.png"];
const urlOf = f => new URL(f, self.registration.scope).href;

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(urlOf))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  let url = event.request.url.split(/[?#]/)[0];
  if (url === urlOf("index.html")) url = urlOf("./");
  if (!FILES.map(urlOf).includes(url)) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(url);
    const fresh = fetch(url, { cache: "no-store" }).then(async res => {
      // Only keep a real copy of the page, never an error or captive-portal page.
      const ok = res.ok && (url !== urlOf("./") || (await res.clone().text()).includes('name="creature-workshop"'));
      if (ok) await cache.put(url, res.clone());
      return res;
    });
    if (hit) { event.waitUntil(fresh.catch(() => {})); return hit; }
    return fresh;
  }));
});
