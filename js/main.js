// 화면 전환, 화면 크기 맞춤, 이용 시간 세기
import { unlockAudio } from './core/sound.js';
import { stop } from './core/voice.js';
import { addSeconds, isLocked } from './core/progress.js';
import home from './screens/home.js';
import game from './screens/game.js';
import { book, coupons } from './screens/book.js';
import settings from './screens/settings.js';
import lock from './screens/lock.js';

const SCREENS = { home, game, book, coupons, settings, lock };
const GUARDED = ['home', 'game', 'book', 'coupons']; // 제한에 걸리면 못 들어가는 화면
const app = document.getElementById('app');
let current = '';
export let GAMES = [];

export function go(name, arg) {
  if (GUARDED.includes(name) && isLocked()) name = 'lock';
  stop();
  current = name;
  app.replaceChildren();
  SCREENS[name](app, arg);
}

// 1280×800 화면을 기기 크기에 맞춰 확대·축소 (남는 곳은 배경색)
function fit() {
  const s = Math.min(innerWidth / 1280, innerHeight / 800);
  app.style.transform = `translate(-50%, -50%) scale(${s})`;
}
addEventListener('resize', fit);
fit();

// 안드로이드 크롬은 첫 터치 전엔 소리를 막는다
addEventListener('pointerdown', unlockAudio, { once: true });
addEventListener('contextmenu', e => e.preventDefault());

// 앱이 화면에 떠 있는 동안만 이용 시간을 센다 (설정·잠금 화면 제외).
// 게임 도중 시간이 끝나면 그 판은 끝까지 하고, 게임 밖으로 나올 때 잠근다.
const TICK = 10;
setInterval(() => {
  if (document.visibilityState !== 'visible' || current === 'settings' || current === 'lock') return;
  addSeconds(TICK);
  if (current !== 'game' && isLocked()) go('lock');
}, TICK * 1000);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

GAMES = await (await fetch('games/index.json')).json();
go('home');
