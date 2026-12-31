// 오프라인 지원: 온라인이면 항상 새 파일(네트워크 우선), 끊기면 저장해 둔 파일.
const CACHE = 'nolbe-v23';
const VOICE = 'nolbe-voice'; // 녹음 음성. 파일 이름이 내용마다 달라서 앱 버전이 올라가도 그대로 쓴다
const CORE = [
  './', 'index.html', 'manifest.json', 'css/app.css', 'css/engines.css',
  'js/main.js', 'js/core/store.js', 'js/core/progress.js', 'js/core/game.js', 'js/core/voice.js', 'js/core/sound.js', 'js/engine/run.js', 'js/engine/maze.js', 'js/engine/order.js','js/engine/food.js','js/engine/kid.js','js/engine/room.js', 'js/core/scenes.js', 'js/core/hangul.js', 'js/core/firstsound.js', 'js/core/makeletter.js', 'js/core/pairs.js', 'js/core/levels.js', 'js/core/syllable.js', 'js/engine/find.js', 'js/core/ability.js', 'js/core/learn.js',
  'js/screens/home.js', 'js/screens/game.js', 'js/screens/book.js', 'js/screens/settings.js', 'js/screens/lock.js',
  'js/engine/a.js', 'js/engine/b.js', 'js/engine/c.js', 'js/engine/candy.js', 'js/engine/fingers.js', 'img/plate-black.png', 'img/plate-white.png', 'js/engine/d.js', 'js/engine/dice.js', 'js/engine/f.js', 'js/engine/jamo.js', 'js/engine/memory.js', 'js/engine/util.js', 'js/engine/write.js', 'js/engine/xylo.js',
  'games/index.json', 'audio/index.json',
  'games/game-02.json', 'games/game-05.json', 'games/game-07.json', 'games/game-08.json', 'games/game-10_14.json', 'games/game-11.json', 'games/game-12.json', 'games/game-13.json', 'games/game-15.json', 'games/game-17.json', 'games/game-18.json', 'games/game-22.json', 'games/game-23.json', 'games/game-27.json', 'games/game-40.json', 'games/game-19.json', 'games/game-20_29.json', 'games/game-21.json', 'games/game-41.json', 'games/game-42.json', 'games/game-43.json', 'games/game-44.json', 'games/game-28.json', 'games/game-31.json', 'games/game-32.json', 'games/game-35.json', 'games/game-36.json', 'games/game-37.json', 'games/game-38.json', 'games/game-39.json',
  'img/icon-192.png', 'img/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== VOICE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.endsWith('.mp3')) { // 음성은 저장해 둔 것부터 (바로 소리 나게)
    e.respondWith(caches.match(e.request.url).then(r => r ?? fetch(e.request)));
    return;
  }
  e.respondWith(fetch(e.request)
    .then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// 앱이 켜지면 빠진 녹음을 뒤에서 4개씩 받아 두고, 안 쓰는 녹음은 지운다. 중간에 끊기면 다음에 켤 때 이어서 받는다.
async function saveVoice() {
  const names = Object.values(await (await fetch('audio/index.json')).json());
  const cache = await caches.open(VOICE);
  const want = new Set(names.map(n => new URL(`audio/${n}`, location).href));
  for (const r of await cache.keys()) want.delete(r.url) || await cache.delete(r);
  const left = [...want];
  await Promise.all(Array.from({ length: 4 }, async () => { while (left.length) await cache.add(left.pop()); }));
}
let saving;
self.addEventListener('message', e => {
  if (e.data === 'voice') e.waitUntil(saving ??= saveVoice().catch(() => {}).finally(() => { saving = null; }));
});
