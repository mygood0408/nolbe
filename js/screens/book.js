// 스티커북(StickerFinal 기찻길 20칸) + 쿠폰함
import { get } from '../core/store.js';
import { BOOK_SIZE, md } from '../core/progress.js';
import { say } from '../core/voice.js';
import { go } from '../main.js';

const PASTEL = ['#FFD6C9', '#D6EBFF', '#D4F3E1', '#E9E1FF', '#FFF0C9'];
const POS = [
  ...[150, 305, 460, 615, 770, 925, 1080].map(x => [x, 120]),
  ...[1040, 880, 720, 560, 400, 240].map(x => [x, 340]),
  ...[250, 385, 520, 655, 790, 925, 1060].map(x => [x, 560]),
];
const RAIL = 'M 30 120 H 1130 A 110 110 0 0 1 1130 340 H 170 A 110 110 0 0 0 170 560 H 1150';

function board(stamps) {
  let s = `<svg class="board" viewBox="0 0 1280 700" width="1280" height="700">
  <path d="${RAIL}" fill="none" stroke="#6D4C41" stroke-width="36" stroke-dasharray="6 14"/>
  <path d="${RAIL}" fill="none" stroke="#757575" stroke-width="20"/>
  <path d="${RAIL}" fill="none" stroke="#FFF8EE" stroke-width="10"/>
  <rect x="0" y="18" width="100" height="50" rx="10" fill="#2E7D32"/><text x="50" y="53" fill="#FFFFFF" font-size="26" font-weight="800" text-anchor="middle">출발</text>
  <g transform="translate(1235 60)"><rect x="-4" y="0" width="8" height="70" fill="#424242"/>
    <rect x="-7" y="-38" width="14" height="76" fill="#FFFFFF" stroke="#C62828" stroke-width="3" transform="rotate(45)"/>
    <rect x="-7" y="-38" width="14" height="76" fill="#FFFFFF" stroke="#C62828" stroke-width="3" transform="rotate(-45)"/></g>
  <rect x="1168" y="500" width="10" height="92" fill="#424242"/><rect x="1110" y="500" width="120" height="16" fill="#C62828"/>
  <rect x="1130" y="500" width="16" height="16" fill="#FFFFFF"/><rect x="1166" y="500" width="16" height="16" fill="#FFFFFF"/><rect x="1202" y="500" width="16" height="16" fill="#FFFFFF"/>
  <circle cx="1222" cy="630" r="48" fill="#FFF0C9" stroke="#C62828" stroke-width="4" stroke-dasharray="8 6"/>
  <text x="1222" y="650" font-size="54" text-anchor="middle">🎁</text>`;
  POS.forEach(([x, y], i) => {
    s += `<circle cx="${x}" cy="${y}" r="50" fill="${PASTEL[i % 5]}" stroke="#FFFFFF" stroke-width="6"/>`;
    s += i < stamps.length
      ? `<g transform="rotate(-12 ${x} ${y})"><circle cx="${x}" cy="${y}" r="40" fill="none" stroke="#C62828" stroke-width="5"/>
         <text x="${x}" y="${y - 5}" class="st">참</text><text x="${x}" y="${y + 17}" class="st">잘했어요</text></g>
         <text x="${x}" y="${y + 78}" class="dt">${md(stamps[i])}</text>`
      : `<text x="${x}" y="${y + 10}" class="no">${i + 1}</text>`;
  });
  // 토끼 기관사 기차는 다음 빈 칸 위에
  if (stamps.length < BOOK_SIZE) {
    const [x, y] = POS[stamps.length];
    s += `<text x="${x - 10}" y="${y - 52}" font-size="56" text-anchor="middle">🚂</text><text x="${x + 22}" y="${y - 78}" font-size="30">🐰</text>`;
  }
  return s + '</svg>';
}

// done: 방금 다 채운 권 { book, stamps } — 다 찬 기찻길을 보여 준 뒤 쿠폰 안내
export function book(root, done) {
  const stamps = done?.stamps ?? get('app.stamps', []);
  const no = done?.book ?? get('app.book', 1);
  root.innerHTML = `<div class="scr"><div class="hd"><button class="back" aria-label="처음으로">←</button>📖 스티커북 ${no}권
    <span class="sub">🏅 ${stamps.length} / ${BOOK_SIZE}</span></div>${board(stamps)}</div>`;
  const scr = root.firstElementChild;
  scr.onclick = e => {
    if (e.target.closest('.back')) go('home');
    const t = e.target.closest('[data-go]');
    if (t) go(t.dataset.go);
  };
  if (done) setTimeout(() => {
    if (!scr.isConnected) return;
    scr.insertAdjacentHTML('beforeend', `<div class="ov"><div class="card"><div class="gift">🎁</div>
      <p>${no}권을 다 채웠어요!<br>선물 쿠폰이 생겼어요</p>
      <div class="row2"><button class="big" data-go="coupons">🎟️ 쿠폰함 보기</button><button class="big" data-go="book">📖 ${no + 1}권 시작</button></div></div></div>`);
    say('스티커북을 다 채웠어! 선물 쿠폰이 생겼어!');
  }, 1500);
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
