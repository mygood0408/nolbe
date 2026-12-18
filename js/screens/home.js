// 홈: 카테고리 칩, 6×2 그리드(페이지), 스티커북·쿠폰함, 부모 설정(3초 꾹)
import { get } from '../core/store.js';
import { hasPlayed, hasPin, BOOK_SIZE } from '../core/progress.js';
import { go, GAMES } from '../main.js';
import { askPin } from './lock.js';

const CATS = ['전체', '색', '그림', '숫자', '한글', '생각', '마음'];
const PER_PAGE = 12;
let cat = '전체';
let page = 0;

export default function home(root) {
  const list = cat === '전체' ? GAMES : GAMES.filter(g => g.category === cat);
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  page = Math.min(page, pages - 1);
  const shown = list.slice(page * PER_PAGE, (page + 1) * PER_PAGE);

  root.innerHTML = `<div class="scr home">
  <div class="top"><div class="logo">놀이배움<small>놀면서 배우자!</small></div>
    <div class="count">🏅 도장 ${get('app.stamps', []).length} / ${BOOK_SIZE} · ${get('app.book', 1)}권</div></div>
  <div class="chips">${CATS.map(c => `<button class="chip${c === cat ? ' on' : ''}" data-cat="${c}">${c}</button>`).join('')}</div>
  <div class="tiles">${shown.length
    ? shown.map(g => `<button class="tile" data-id="${g.id}">${hasPlayed(g.id) ? '<span class="star">⭐</span>' : ''}<span class="ic">${g.icon}</span><span class="nm">${g.title}</span></button>`).join('')
    : '<p class="empty">곧 만나요!</p>'}</div>
  <div class="dots">${Array.from({ length: pages }, (_, i) => `<button class="${i === page ? 'on' : ''}" data-page="${i}" aria-label="${i + 1}쪽"></button>`).join('')}</div>
  <div class="bottom">
    <div class="btnrow"><button class="big" data-go="book">📖 스티커북</button><button class="big" data-go="coupons">🎟️ 쿠폰함</button></div>
    <button class="gear" aria-label="부모 설정, 3초 길게 누르기"><b>⚙️</b>3초 꾹</button></div>
  </div>`;

  // 이벤트는 #app(root)이 아니라 이 화면 요소에 단다. root에 달면 다른 화면에서도 계속 동작한다.
  const scr = root.firstElementChild;
  let swiped = false;
  scr.onclick = e => {
    const b = e.target.closest('button');
    if (!b || swiped) return;
    if (b.dataset.cat) { cat = b.dataset.cat; page = 0; home(root); }
    else if (b.dataset.page) { page = +b.dataset.page; home(root); }
    else if (b.dataset.id) go('game', GAMES.find(g => g.id === b.dataset.id));
    else if (b.dataset.go) go(b.dataset.go);
  };

  // 옆으로 밀어서 페이지 넘기기
  const tiles = scr.querySelector('.tiles');
  let x0 = 0;
  tiles.onpointerdown = e => { x0 = e.clientX; swiped = false; };
  tiles.onpointerup = e => {
    const dx = e.clientX - x0;
    if (Math.abs(dx) < 80 || pages < 2) return;
    swiped = true;
    page = Math.max(0, Math.min(pages - 1, page + (dx < 0 ? 1 : -1)));
    setTimeout(() => home(root)); // 뒤따르는 click이 타일을 열지 않게 한 박자 늦춘다
  };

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
