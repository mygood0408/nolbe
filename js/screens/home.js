// 홈: 분류 카드 5장 → 그 분류의 게임 목록(5×2, 빈 칸은 "곧 만나요"). 스티커북·쿠폰함·부모 설정(3초 꾹)은 카드 화면에
import { get, face } from '../core/store.js';
import { hasPlayed, hasPin, BOOK_SIZE } from '../core/progress.js';
import { go, GAMES } from '../main.js';
import { say, LINES } from '../core/voice.js';
import { askPin } from './lock.js';
import { LEVELED } from '../core/levels.js';
import { progress } from '../core/ability.js';
import { STAGES, stage as hangulStage } from '../core/hangul.js';
import { set } from '../core/store.js';

// [분류 이름(games.json의 category), 그림, 눌렀을 때 읽는 말 번호는 순서와 같다]
const CATS = [['수', '🔢'], ['글', '<b class="hg">가나<br>다라</b>'], ['관찰·집중', '🔍'], ['논리·순서', '🧩'], ['오감·표현', '💗']];
const LABEL = { 수: '숫자', 글: '한글' }; // 화면에 보이는 이름 (games.json의 분류 이름은 그대로)
const SLOTS = 10;
let cat = null; // null이면 카드 화면. 게임을 하고 돌아오면 보던 분류 목록으로 온다

export default function home(root) {
  root.innerHTML = cat === null ? cards() : tiles();
  // 이벤트는 #app(root)이 아니라 이 화면 요소에 단다. root에 달면 다른 화면에서도 계속 동작한다.
  const scr = root.firstElementChild;
  scr.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cat) { cat = +b.dataset.cat; home(root); say(LINES.cats[cat]); }
    else if (b.dataset.id) go('game', GAMES.find(g => g.id === b.dataset.id));
    else if (b.dataset.go) go(b.dataset.go);
    else if (b.classList.contains('soon')) say(LINES.soon);
    else if (b.classList.contains('back')) { cat = null; home(root); }
  };
  if (cat !== null) { longPress(scr); return; }
  say(LINES.home);

  // 부모 설정: 3초 길게 누르기 (비밀번호를 정해 두었으면 비밀번호도 확인)
  const gear = scr.querySelector('.gear');
  let timer;
  const cancel = () => { clearTimeout(timer); gear.classList.remove('hold'); };
  gear.onpointerdown = () => {
    gear.classList.add('hold');
    timer = setTimeout(() => { cancel(); hasPin() ? askPin(() => go('settings')) : go('settings'); }, 3000);
  };
  gear.onpointerup = gear.onpointerleave = gear.onpointercancel = cancel;
}

function cards() {
  return `<div class="scr home">
  <div class="top"><div class="logo">놀이배움<small>놀면서 배우자!</small></div>
    <div class="count">🏅 도장 ${get('app.stamps', []).length} / ${BOOK_SIZE} · ${get('app.book', 1)}권</div></div>
  <div class="cats">${CATS.map(([name, pic], i) => `<button class="cat" data-cat="${i}"><span>${pic}</span><small>${LABEL[name] ?? name}</small></button>`).join('')}</div>
  <div class="bottom">
    <div class="ask"><span>${face()}</span><p>${LINES.home}</p></div>
    <div class="btnrow"><button class="big" data-go="book">📖 스티커북</button><button class="big" data-go="coupons">🎟️ 쿠폰함</button></div>
    <button class="gear" aria-label="부모 설정, 3초 길게 누르기"><b>⚙️</b>3초 꾹</button></div>
  </div>`;
}

function tiles() {
  const list = GAMES.filter(g => g.category === CATS[cat][0]);
  return `<div class="scr home">
  <div class="top"><button class="back" aria-label="처음으로">←</button>
    <div class="minis">${CATS.map(([name, pic], i) => `<button class="mini${i === cat ? ' on' : ''}" data-cat="${i}" aria-label="${LABEL[name] ?? name}"><span>${pic}</span><small>${LABEL[name] ?? name}</small></button>`).join('')}</div></div>
  <div class="tiles">${list.map(g => `<button class="tile" data-id="${g.id}">${hasPlayed(g.id) ? '<span class="star">⭐</span>' : ''}${LEVELED[g.id.slice(5)] || g.id === 'game-19' ? `<span class="lv">${(LEVELED[g.id.slice(5)] ?? ['', 5])[1]}단계</span>` : ''}<span class="ic">${g.icon}</span><span class="nm">${g.title}</span></button>`).join('')}${
    '<button class="soon" aria-label="곧 만나요"><span>🐰</span></button>'.repeat(Math.max(0, SLOTS - list.length))}</div>
  </div>`;
}

// 단계가 있는 게임 타일을 꾹 누르면 단계를 고른다. 한글 따라 쓰기는 역(1~6단계), 나머지는 자동 또는 1~N단계
function longPress(scr) {
  let timer, held = false;
  const cancel = () => clearTimeout(timer);
  scr.addEventListener('contextmenu', e => e.target.closest('.tile') && e.preventDefault());
  scr.addEventListener('click', e => { if (held) { held = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  scr.addEventListener('pointerdown', e => {
    const t = e.target.closest('.tile');
    const id = t?.dataset.id.slice(5);
    if (!t || !(id in LEVELED || id === '19')) return;
    timer = setTimeout(() => { held = true; levelSheet(scr, t.dataset.id, id); }, 600);
  });
  ['pointerup', 'pointerleave', 'pointercancel', 'pointermove'].forEach(ev => scr.addEventListener(ev, e => {
    if (ev !== 'pointermove' || e.target.closest('.tile') === null) cancel();
    if (ev === 'pointerup' || ev === 'pointercancel') setTimeout(() => { held = false; }, 150); // 손을 뗄 때 오는 클릭 한 번만 막는다
  }));
}

function levelSheet(scr, gid, id) {
  const g = GAMES.find(x => x.id === gid), isHangul = id === '19';
  const now = isHangul ? hangulStage() : get(`app.level.${id}`, 0);
  const opts = isHangul ? STAGES.map(([pic, name], i) => [i + 1, `${pic} ${name}`]) : [[0, '자동'], ...Array.from({ length: LEVELED[id][1] }, (_, i) => [i + 1, `${i + 1}단계`])];
  const p = isHangul ? null : progress(id);
  const ov = document.createElement('div');
  ov.className = 'ov lvl';
  ov.innerHTML = `<div class="card"><h2>${g.icon} ${g.title}</h2><p>${isHangul ? '어느 역에서 시작할까?' : `단계를 골라 보세요${p ? `<br><small>자동: 지금 ${p.lv}단계 (${p.n}/10)</small>` : ''}`}</p>
    <div class="seg wrap">${opts.map(([v, label]) => `<button data-v="${v}" class="${v === now ? 'on' : ''}">${label}</button>`).join('')}</div>
    <button class="big" data-close>닫기</button></div>`;
  ov.onclick = e => {
    const b = e.target.closest('button');
    if (b?.dataset.v !== undefined) { isHangul ? set('hangul.stage', +b.dataset.v) : set(`app.level.${id}`, +b.dataset.v); ov.remove(); }
    else if (b || e.target === ov) ov.remove();
  };
  scr.append(ov);
}
