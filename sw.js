// 오프라인 지원: 온라인이면 항상 새 파일(네트워크 우선), 끊기면 저장해 둔 파일.
const CACHE = 'nolbe-v4';
const CORE = [
  './', 'index.html', 'manifest.json', 'css/app.css', 'css/engines.css',
  'js/main.js', 'js/core/store.js', 'js/core/progress.js', 'js/core/game.js', 'js/core/voice.js', 'js/core/sound.js',
  'js/screens/home.js', 'js/screens/game.js', 'js/screens/book.js', 'js/screens/settings.js', 'js/screens/lock.js',
  'js/engine/a.js', 'js/engine/b.js', 'js/engine/c.js', 'js/engine/candy.js', 'img/plate-black.png', 'img/plate-white.png', 'js/engine/fingers.js', 'js/engine/d.js', 'js/engine/dice.js', 'js/engine/f.js', 'js/engine/jamo.js', 'js/engine/memory.js', 'js/engine/util.js', 'js/engine/write.js', 'js/engine/xylo.js',
  'games/index.json',
  'games/game-02.json', 'games/game-05.json', 'games/game-07.json', 'games/game-08.json', 'games/game-09.json', 'games/game-10.json', 'games/game-11.json', 'games/game-12.json', 'games/game-13.json', 'games/game-14.json', 'games/game-15.json', 'games/game-16.json', 'games/game-17.json', 'games/game-18.json', 'games/game-19.json', 'games/game-20.json', 'games/game-21.json', 'games/game-22.json', 'games/game-23.json', 'games/game-27.json', 'games/game-28.json', 'games/game-29.json', 'games/game-31.json', 'games/game-32.json', 'games/game-34.json', 'games/game-35.json', 'games/game-36.json', 'games/game-37.json',
  'img/icon-192.png', 'img/icon-512.png',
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
