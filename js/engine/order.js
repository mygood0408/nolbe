// 39번 주문 받기 (B · 손님과 주문서는 따로, 주문서는 한 줄, 재료는 오른쪽 두 줄).
// round = { menu: 'ice'|'burger'|'pizza', steps: [[재료...], ...], side?: [재료...], hide?: 주문서를 가리는 초 }
// steps는 차례대로, 한 단계 안에서는 아무 순서나. side는 접시 '옆'에 놓는다. 끌어 놓거나 누르면 다음 자리로 간다.
import { point, box, gap, shake, shuffle } from './util.js';
import { sfx } from '../core/sound.js';

export const FOOD = {
  cone: ['🔻', '콘'], straw: ['🍓', '딸기'], choco: ['🍫', '초코'], banana: ['🍌', '바나나'], cherry: ['🍒', '체리'], cookie: ['🍪', '과자'],
  bun: ['🫓', '아래 빵'], patty: ['🥩', '고기'], cheese: ['🧀', '치즈'], lettuce: ['🥬', '채소'], tomato: ['🍅', '토마토'], top: ['🍞', '위 빵'],
  dough: ['⚪', '도우'], sauce: ['🥫', '소스'], pepper: ['🫑', '피망'], mushroom: ['🍄', '버섯'], juice: ['🧃', '주스'],
};
const MENU = {
  ice: ['cone', 'straw', 'choco', 'banana', 'cherry', 'cookie'],
  burger: ['bun', 'patty', 'cheese', 'lettuce', 'tomato', 'top'],
  pizza: ['dough', 'sauce', 'cheese', 'pepper', 'mushroom', 'tomato'],
};
const NOTES = ['C', 'D', 'E', 'G', 'A'];

export function mount(el, round, onAnswer) {
  const need = [...round.steps.flat(), ...(round.side ?? [])];
  // 옆에 놓는 것이 메뉴에 없으면, 이번 주문에 안 쓰는 재료 하나와 바꾼다
  const shown = [...MENU[round.menu]];
  for (const k of round.side ?? []) if (!shown.includes(k)) shown[shown.findLastIndex(x => !need.includes(x))] = k;
  el.innerHTML = `<div class="eq39 ${round.menu}">
    <span class="who">🐻</span>
    <div class="slip" aria-label="주문서">${need.map(k => `<span>${FOOD[k][0]}${round.side?.includes(k) ? '<small>옆</small>' : ''}</span>`).join('')}</div>
    <div class="dish"></div>${round.side ? '<div class="side" aria-label="접시 옆">옆</div>' : ''}
    <div class="shelf">${shown.map(k => `<button data-k="${k}" aria-label="${FOOD[k][1]}">${FOOD[k][0]}<b>${FOOD[k][1]}</b></button>`).join('')}</div></div>`;
  const root = el.firstElementChild, dish = root.querySelector('.dish'), side = root.querySelector('.side'), slip = root.querySelector('.slip');
  const left = round.steps.map(s => [...s]), beside = [...(round.side ?? [])];
  let placed = 0, timer;
  const want = () => left.find(s => s.length);

  function drop(key, where) {
    const list = where === side ? beside : want();
    const i = list?.indexOf(key) ?? -1;
    if (i < 0) return false;
    list.splice(i, 1);
    where.insertAdjacentHTML('beforeend', `<span class="f ${key}">${FOOD[key][0]}</span>`);
    sfx.note(NOTES[placed % NOTES.length]);
    if (++placed === need.length) { root.classList.add('end'); slip.classList.remove('hide'); onAnswer(true); }
    return true;
  }

  root.onpointerdown = e => {
    const b = e.target.closest('.shelf button');
    if (!b || root.classList.contains('end')) return;
    b.setPointerCapture(e.pointerId);
    const from = box(el, b), [sx, sy] = point(el, e);
    let at = [from.cx, from.cy], far = false;
    b.onpointermove = ev => {
      const [x, y] = point(el, ev);
      far ||= Math.hypot(x - sx, y - sy) > 20;
      at = [from.cx + x - sx, from.cy + y - sy];
      b.style.translate = `${x - sx}px ${y - sy}px`;
    };
    b.onpointerup = b.onpointercancel = () => {
      b.onpointermove = b.onpointerup = b.onpointercancel = null;
      b.style.translate = '';
      const key = b.dataset.k;
      // 누르기만 하면 그 재료가 갈 자리로, 끌면 놓은 곳으로
      let to = !far ? (beside.includes(key) && !want()?.includes(key) ? side : dish)
        : side && gap(at, box(el, side)) <= 40 ? side : gap(at, box(el, dish)) <= 60 ? dish : null;
      if (to && !drop(key, to)) { shake(b); onAnswer(false); }
    };
  };

  // 기억하기 단계: 잠깐 보여 주고 가린다. 힌트를 누르면 다시 보인다
  const hide = () => { if (round.hide) timer = setTimeout(() => slip.classList.add('hide'), round.hide * 1000); };

  return {
    start() { clearTimeout(timer); slip.classList.remove('hide'); hide(); },
    hint: on => {
      if (on) slip.classList.remove('hide');
      const next = want()?.[0] ?? beside[0];
      root.querySelectorAll('.shelf button').forEach(b => b.classList.toggle('hl', on && b.dataset.k === next));
    },
  };
}
