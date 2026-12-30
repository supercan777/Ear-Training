// 연습용(index.html)만 오프라인에서도 열리게 함. 선생님·학생 입장·리모컨 페이지는 건드리지 않음.
const PAGE_CACHE = 'ear-page-v1', TRACK_CACHE = 'ear-tracks-v1';
const BASE = new URL('./', self.location).pathname;
const FILES = ['index.html', 'app.js', 'manifest.json', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const isIndex = path => path === BASE || path === BASE + 'index.html';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(PAGE_CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('ear-') && k !== PAGE_CACHE && k !== TRACK_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// 인터넷이 되면 항상 최신 파일, 안 되거나 4초 넘게 느리면 저장해 둔 파일
async function fresh(request, key) {
  const cache = await caches.open(PAGE_CACHE);
  const net = fetch(request, { cache: 'no-cache' }).then(r => { if (r.ok) cache.put(key, r.clone()); return r; });
  net.catch(() => {});
  const saved = await cache.match(key);
  if (!saved) return net;
  return Promise.race([net.then(r => r.ok ? r : saved).catch(() => saved), new Promise(r => setTimeout(() => r(saved), 4000))]);
}
// 음원은 한 번 받으면 저장해 두고 다시 씀
async function track(request) {
  const cache = await caches.open(TRACK_CACHE), saved = await cache.match(request.url);
  if (saved) return saved;
  const r = await fetch(request);
  if (r.status === 200) cache.put(request.url, r.clone()).catch(() => {});
  return r;
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  if (req.mode === 'navigate') { if (isIndex(url.pathname)) e.respondWith(fresh(new Request(BASE + 'index.html'), 'index.html')); return; }
  const name = url.pathname.slice(BASE.length);
  if (FILES.includes(name) && name !== 'index.html') return e.respondWith(fresh(req, name));
  if (/^[1-5]\.mp3$/.test(name) && !req.headers.has('range') && req.referrer && isIndex(new URL(req.referrer).pathname)) e.respondWith(track(req));
});
