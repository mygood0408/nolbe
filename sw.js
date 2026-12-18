// 오프라인 지원: 온라인이면 항상 새 파일(네트워크 우선), 끊기면 저장해 둔 파일.
const CACHE = 'nolbe-v2';
const CORE = [
  './', 'index.html', 'manifest.json', 'css/app.css',
  'js/main.js', 'js/core/store.js', 'js/core/progress.js', 'js/core/game.js', 'js/core/voice.js', 'js/core/sound.js',
  'js/screens/home.js', 'js/screens/game.js', 'js/screens/book.js', 'js/screens/settings.js', 'js/screens/lock.js',
  'js/engine/test.js', 'games/index.json', 'games/game-test.json', 'img/icon-192.png', 'img/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request)
    .then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
