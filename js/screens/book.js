// 스티커북(StickerFinal 기찻길 20칸) + 쿠폰함
import { get, set } from '../core/store.js';
import { BOOK_SIZE, md } from '../core/progress.js';
import { say } from '../core/voice.js';
import { sfx } from '../core/sound.js';
import { go } from '../main.js';

const PASTEL = ['#FFD6C9', '#D6EBFF', '#D4F3E1', '#E9E1FF', '#FFF0C9'];
const ROW1 = [150, 305, 460, 615, 770, 925, 1080];
const ROW2 = [1040, 880, 720, 560, 400, 240];
const ROW3 = [250, 385, 520, 655, 790, 925, 1060];
const POS = [...ROW1.map(x => [x, 120]), ...ROW2.map(x => [x, 340]), ...ROW3.map(x => [x, 560])];
const RAIL = 'M 30 120 H 1130 A 110 110 0 0 1 1130 340 H 170 A 110 110 0 0 0 170 560 H 1150';

// 레일 처음부터 각 정거장까지의 거리 (직선 1100 → 반원 → 직선 960 → 반원 → 직선)
const ARC = Math.PI * 110;
const LEN = [
  ...ROW1.map(x => x - 30),
  ...ROW2.map(x => 1100 + ARC + (1130 - x)),
  ...ROW3.map(x => 1100 + ARC + 960 + ARC + (x - 170)),
];
const LIFT = 52; // 기차가 정거장 위로 떠 있는 높이 (정거장 반지름 50)
const START = 55; // 도장이 없을 때 기차 위치 (레일 처음이면 기차 뒤가 화면 밖으로 잘린다)

// 기차 A: 빨간 증기기관차, 운전칸 창문에 토끼. 앞쪽이 오른쪽, 바퀴 바닥이 y=0
const wheels = [-36, -6, 28].map(x => `<circle cx="${x}" cy="-10" r="10" fill="#424242"/><circle cx="${x}" cy="-10" r="3.5" fill="#FFD54F"/>`).join('');
const TRAIN = `<g class="train"><g>
  <rect x="-12" y="-46" width="58" height="30" rx="12" fill="#E53935"/>
  <rect x="24" y="-62" width="12" height="18" fill="#424242"/><rect x="20" y="-66" width="20" height="6" rx="2" fill="#424242"/>
  <rect x="-50" y="-72" width="42" height="56" rx="6" fill="#C62828"/><rect x="-55" y="-78" width="52" height="9" rx="3" fill="#4A3426"/>
  <rect x="-44" y="-65" width="30" height="27" rx="4" fill="#FFF8EE"/><text x="-29" y="-40" font-size="26" text-anchor="middle">🐰</text>
  <polygon points="46,-22 58,-8 46,-8" fill="#4A3426"/><rect x="-55" y="-20" width="104" height="8" rx="3" fill="#4A3426"/>
  ${wheels}</g></g>`;

function station(i, date) {
  const [x, y] = POS[i];
  const body = date
    ? `<g transform="rotate(-12 ${x} ${y})"><circle cx="${x}" cy="${y}" r="40" fill="none" stroke="#C62828" stroke-width="5"/>
       <text x="${x}" y="${y - 5}" class="st">참</text><text x="${x}" y="${y + 17}" class="st">잘했어요</text></g>
       <text x="${x}" y="${y + 78}" class="dt">${md(date)}</text>`
    : `<text x="${x}" y="${y + 10}" class="no">${i + 1}</text>`;
  return `<circle cx="${x}" cy="${y}" r="50" fill="${PASTEL[i % 5]}" stroke="#FFFFFF" stroke-width="6"/>${body}`;
}

// shown: 처음부터 도장이 보이는 칸 수 (나머지는 기차가 도착하면 찍힌다)
function board(stamps, shown) {
  return `<svg class="board" viewBox="0 0 1280 700" width="1280" height="700">
  <path d="${RAIL}" fill="none" stroke="#6D4C41" stroke-width="36" stroke-dasharray="6 14"/>
  <path class="rail" d="${RAIL}" fill="none" stroke="#757575" stroke-width="20"/>
  <path d="${RAIL}" fill="none" stroke="#FFF8EE" stroke-width="10"/>
  <rect x="0" y="152" width="100" height="50" rx="10" fill="#2E7D32"/><text x="50" y="187" fill="#FFFFFF" font-size="26" font-weight="800" text-anchor="middle">출발</text>
  <g transform="translate(1235 60)"><rect x="-4" y="0" width="8" height="70" fill="#424242"/>
    <rect x="-7" y="-38" width="14" height="76" fill="#FFFFFF" stroke="#C62828" stroke-width="3" transform="rotate(45)"/>
    <rect x="-7" y="-38" width="14" height="76" fill="#FFFFFF" stroke="#C62828" stroke-width="3" transform="rotate(-45)"/></g>
  <rect x="1168" y="500" width="10" height="92" fill="#424242"/><rect x="1110" y="500" width="120" height="16" fill="#C62828"/>
  <rect x="1130" y="500" width="16" height="16" fill="#FFFFFF"/><rect x="1166" y="500" width="16" height="16" fill="#FFFFFF"/><rect x="1202" y="500" width="16" height="16" fill="#FFFFFF"/>
  <circle cx="1222" cy="630" r="48" fill="#FFF0C9" stroke="#C62828" stroke-width="4" stroke-dasharray="8 6"/>
  <text x="1222" y="650" font-size="54" text-anchor="middle">🎁</text>
  ${POS.map((_, i) => `<g class="stn" data-i="${i}">${station(i, i < shown ? stamps[i] : null)}</g>`).join('')}
  ${TRAIN}</svg>`;
}

function place(train, path, len) {
  const p = path.getPointAtLength(len);
  const q = path.getPointAtLength(Math.min(len + 1, path.getTotalLength()));
  train.setAttribute('transform', `translate(${p.x} ${p.y - LIFT})`);
  train.firstElementChild.setAttribute('transform', `scale(${q.x < p.x - 0.01 ? -1 : 1} 1)`); // 왼쪽으로 가면 뒤집기
}

function drive(train, path, from, to) {
  const dur = Math.max(900, Math.abs(to - from) * 2.2);
  const t0 = performance.now();
  return new Promise(done => {
    const step = now => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      place(train, path, from + (to - from) * e);
      k < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  });
}

// done: 방금 다 채운 권 { book, stamps } — 기차가 마지막 칸까지 간 뒤 쿠폰 안내
export async function book(root, done) {
  const stamps = done?.stamps ?? get('app.stamps', []);
  const no = done?.book ?? get('app.book', 1);
  const seen = get('app.bookSeen', { book: no, n: 0 });
  const shown = Math.min(seen.book === no ? seen.n : 0, stamps.length);

  root.innerHTML = `<div class="scr"><div class="hd"><button class="back" aria-label="처음으로">←</button>📖 스티커북 ${no}권
    <span class="sub">🏅 ${stamps.length} / ${BOOK_SIZE}</span></div>${board(stamps, shown)}</div>`;
  const scr = root.firstElementChild;
  scr.onclick = e => {
    if (e.target.closest('.back')) go('home');
    const t = e.target.closest('[data-go]');
    if (t) go(t.dataset.go);
  };

  // 기차는 마지막으로 본 도장 위(없으면 출발점)에서 시작해, 새 도장마다 한 칸씩 달려가 도장을 찍는다
  const path = scr.querySelector('.rail');
  const train = scr.querySelector('.train');
  let at = shown ? LEN[shown - 1] : START;
  place(train, path, at);
  for (let i = shown; i < stamps.length; i++) {
    await drive(train, path, at, LEN[i]);
    if (!scr.isConnected) return;
    at = LEN[i];
    scr.querySelector(`.stn[data-i="${i}"]`).innerHTML = station(i, stamps[i]);
    sfx.stamp();
    set('app.bookSeen', { book: no, n: i + 1 });
  }

  if (done) setTimeout(() => {
    if (!scr.isConnected) return;
    scr.insertAdjacentHTML('beforeend', `<div class="ov"><div class="card"><div class="gift">🎁</div>
      <p>${no}권을 다 채웠어요!<br>선물 쿠폰이 생겼어요</p>
      <div class="row2"><button class="big" data-go="coupons">🎟️ 쿠폰함 보기</button><button class="big" data-go="book">📖 ${no + 1}권 시작</button></div></div></div>`);
    say('스티커북을 다 채웠어! 선물 쿠폰이 생겼어!');
  }, 800);
}

export function coupons(root) {
  const list = get('app.coupons', []);
  const left = BOOK_SIZE - get('app.stamps', []).length;
  root.innerHTML = `<div class="scr"><div class="hd"><button class="back" aria-label="처음으로">←</button>🎟️ 쿠폰함
    <span class="sub">모은 쿠폰 ${list.length}장</span></div>
  <div class="cards">${[...list].reverse().map(c => `<div class="coupon"><span class="gift">🎁</span>
    <div><b>큰 선물 쿠폰</b><span>스티커북 ${c.book}권 완성</span><span>${md(c.date, true)}</span></div></div>`).join('')}
    <div class="coupon next"><span class="gift">🔒</span><div><b>다음 쿠폰</b><span>도장 ${left}개 더 모으면!</span></div></div>
  </div></div>`;
  root.querySelector('.back').onclick = () => go('home');
}
