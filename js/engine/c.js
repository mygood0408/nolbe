// 엔진 C · 순서 맞추기: size가 작은 것부터 차례로 누르면, 누른 카드가 앞쪽 빈자리로 옮겨 가며 줄이 선다.
// round.cards = true 이면 크기가 같은 그림 카드(이야기·하루 일과), 아니면 size대로 커지는 그림(키 순서)
import { shuffle, shake } from './util.js';
import { sfx } from '../core/sound.js';

const NOTES = ['C', 'D', 'E', 'G', 'A'];

// 카드 놓기(이야기·하루 일과): 카드를 누르면 다음 빈칸으로. 칸이 다 차면 판정해 틀린 카드만 내려온다
function slots(el, round, onAnswer) {
  const goal = [...round.items].sort((a, b) => a.size - b.size);
  let shown;
  do shown = shuffle(round.items); while (shown.every((it, i) => it === goal[i]));
  el.innerHTML = `<div class="eo">${round.sky ? '<div class="band" aria-label="하늘 띠"><span>🌅</span><span>☀️</span><span>🌙</span></div>' : ''}
    <div class="slots">${goal.map((_, i) => `<div class="slot">${'①②③④'[i]}</div>`).join('')}</div>
    <div class="pool">${shown.map(it => `<div class="home"><button class="ani" data-k="${goal.indexOf(it)}" aria-label="${it.label}"><span>${it.pic}</span><b>${it.label}</b></button></div>`).join('')}</div></div>`;
  const root = el.firstElementChild, box = [...root.querySelectorAll('.slot')], cards = [...root.querySelectorAll('.ani')];
  const home = new Map(cards.map(b => [b, b.parentNode]));
  let busy = false;

  root.onclick = e => {
    const b = e.target.closest('.ani:not(.done)');
    if (!b || busy) return;
    if (b.parentNode.classList.contains('slot')) { home.get(b).append(b); return; } // 판정 전에는 다시 뺄 수 있다
    box.find(s => !s.firstElementChild).append(b);
    if (!box.every(s => s.firstElementChild)) { sfx.note(NOTES[box.filter(s => s.firstElementChild).length - 1]); return; }
    const wrong = box.map(s => s.firstElementChild).filter((n, i) => +n.dataset.k !== i);
    round.score ??= (box.length - wrong.length) / box.length;
    box.forEach((s, i) => { if (+s.firstElementChild.dataset.k === i) s.firstElementChild.classList.add('done'); });
    if (!wrong.length) { root.classList.add('end'); onAnswer(true); return; }
    busy = true;
    wrong.forEach(shake);
    onAnswer(false);
    setTimeout(() => { wrong.forEach(n => home.get(n).append(n)); busy = false; }, 600);
  };
  return {
    hint: on => {
      const i = box.findIndex(s => !s.querySelector('.done'));
      cards.forEach(n => n.classList.toggle('hl', on && +n.dataset.k === i));
    },
  };
}

export function mount(el, round, onAnswer) {
  if (round.cards) return slots(el, round, onAnswer);
  const goal = [...round.items].sort((a, b) => a.size - b.size);
  let shown;
  do shown = shuffle(round.items); while (shown.every((it, i) => it === goal[i]));
  const fs = it => 70 + goal.indexOf(it) * (150 / (goal.length - 1)); // 작은 것 70px ~ 큰 것 220px
  el.innerHTML = `<div class="ec${round.cards ? ' cardrow' : ''}"><div class="line">${shown.map(it =>
    `<button class="ani" data-k="${goal.indexOf(it)}" aria-label="${it.label ?? ''}" style="--f:${fs(it)}px"><span>${it.pic}</span>${round.cards ? `<b>${it.label}</b>` : ''}</button>`).join('')}</div></div>`;
  const line = el.querySelector('.line');
  let n = 0;

  // 자리를 옮긴 뒤 원래 자리에서 미끄러져 오도록(FLIP)
  function moveTo(b, i) {
    const kids = [...line.children], k = line.getBoundingClientRect().width / line.offsetWidth;
    const before = new Map(kids.map(c => [c, c.getBoundingClientRect().left]));
    line.insertBefore(b, line.children[i]);
    kids.forEach(c => {
      const dx = (before.get(c) - c.getBoundingClientRect().left) / k;
      if (dx) c.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 350, easing: 'ease-out' });
    });
  }

  el.onclick = e => {
    const b = e.target.closest('.ani:not(.done)');
    if (!b) return;
    if (+b.dataset.k !== n) { shake(b); onAnswer(false); return; }
    moveTo(b, n);
    b.classList.add('done');
    b.dataset.n = ++n;
    if (n === goal.length) onAnswer(true); else sfx.note(NOTES[n - 1]);
  };

  return {
    hint: on => el.querySelectorAll('.ani').forEach(b => b.classList.toggle('hl', on && +b.dataset.k === n)),
  };
}
