// 화면 전환, 화면 크기 맞춤, 이용 시간 세기
import { unlockAudio } from './core/sound.js';
import { stop } from './core/voice.js';
import { addSeconds, isLocked } from './core/progress.js';
import home from './screens/home.js';
import game from './screens/game.js';
import { book, coupons } from './screens/book.js';
import settings from './screens/settings.js';
import lock from './screens/lock.js';
import { renumber, resetStamps, shiftHangul } from './core/store.js';

renumber();
resetStamps();
shiftHangul();

const SCREENS = { home, game, book, coupons, settings, lock };
const GUARDED = ['home', 'game', 'book', 'coupons']; // 제한에 걸리면 못 들어가는 화면
const app = document.getElementById('app');
let current = '';
export let GAMES = [];

export function go(name, arg) {
  if (GUARDED.includes(name) && isLocked()) name = 'lock';
  stop();
  allowPortrait(false);
  current = name;
  app.replaceChildren();
  SCREENS[name](app, arg);
}

// 1280×800 화면을 기기 크기에 맞춰 확대·축소 (남는 곳은 배경색).
// 세로 지원 게임에서 기기가 세로면 800×1280 화면(.port)으로 바꾼다.
let portrait = null;
function fit() {
  const port = portrait && innerHeight > innerWidth;
  const [w, h] = port ? [800, 1280] : [1280, 800];
  app.classList.toggle('port', !!port);
  app.style.width = w + 'px';
  app.style.height = h + 'px';
  app.style.transform = `translate(-50%, -50%) scale(${Math.min(innerWidth / w, innerHeight / h)})`;
}
// 설치한 앱(전체 화면)에서만 회전 고정이 먹는다. 브라우저 탭에서는 조용히 넘어간다.
export function allowPortrait(ok) {
  if (ok === portrait) return;
  portrait = ok;
  screen.orientation?.lock?.(ok ? 'any' : 'landscape').catch(() => {});
  fit();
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

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
  const saveVoice = () => navigator.serviceWorker.ready.then(r => r.active.postMessage('voice')); // 녹음 음성 저장 시작
  saveVoice();
  navigator.serviceWorker.addEventListener('controllerchange', saveVoice); // 새 버전으로 바뀐 직후에도
}

GAMES = await (await fetch('games/index.json')).json();
go('home');
