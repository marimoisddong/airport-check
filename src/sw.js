// 공항에서 인터넷이 끊겨도 체크리스트가 열리게 한다. 항상 새 파일을 먼저 받고, 실패하면 저장본을 쓴다.
const NAME = 'airport-check-__VERSION__';
const SHELL = ['./', 'app.js', 'core.js', 'view.js', 'style.css', 'data/app.json', 'icon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(NAME).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('airport-check-') && n !== NAME).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(NAME).then((c) => c.put(e.request, copy)); } return r; })
    .catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('./') : null) || Response.error()));
});
