// 엔진 C · 순서 맞추기: size가 작은 것부터 차례로 누르면, 누른 카드가 앞쪽 빈자리로 옮겨 가며 줄이 선다.
import { shuffle, shake } from './util.js';
import { sfx } from '../core/sound.js';

const NOTES = ['C', 'D', 'E', 'G', 'A'];

export function mount(el, round, onAnswer) {
  const goal = [...round.items].sort((a, b) => a.size - b.size);
  let shown;
  do shown = shuffle(round.items); while (shown.every((it, i) => it === goal[i]));
  const fs = it => 70 + goal.indexOf(it) * (150 / (goal.length - 1)); // 작은 것 70px ~ 큰 것 220px
  el.innerHTML = `<div class="ec"><div class="line">${shown.map(it =>
    `<button class="ani" data-k="${goal.indexOf(it)}" aria-label="${it.label ?? ''}" style="--f:${fs(it)}px">${it.pic}</button>`).join('')}</div></div>`;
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
