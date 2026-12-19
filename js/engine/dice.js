// 맞춤 게임 15 · 주사위 놀이: 주사위를 눌러 굴리고, 나온 눈의 수를 고른다. round.values = 나올 수 있는 수
import { shuffle, pickOne, shake } from './util.js';
import { sfx } from '../core/sound.js';

const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const die = v => Array.from({ length: 9 }, (_, i) => `<i${PIPS[v].includes(i + 1) ? ' class="on"' : ''}></i>`).join('');

export function mount(el, round, onAnswer) {
  const value = pickOne(round.values);
  const others = shuffle([1, 2, 3, 4, 5, 6].filter(n => n !== value && Math.abs(n - value) <= 3)).slice(0, 2);
  const opts = [value, ...others].sort((a, b) => a - b);
  el.innerHTML = `<div class="ei"><button class="die" aria-label="주사위 굴리기">${die(6)}</button><div class="arrow">➜</div>
    <div class="opts off">${opts.map(n => `<button class="opt num" data-v="${n}">${n}</button>`).join('')}</div></div>`;
  const d = el.querySelector('.die'), box = el.querySelector('.opts');
  let state = 'ready';

  d.onclick = () => {
    if (state !== 'ready') return;
    state = 'roll';
    d.classList.add('roll');
    let n = 0;
    const timer = setInterval(() => {
      n++;
      d.innerHTML = die(n < 9 ? 1 + n % 6 : value);
      if (n < 9) { if (n % 2) sfx.note(pickOne(['C', 'D', 'E'])); return; }
      clearInterval(timer);
      d.classList.remove('roll');
      d.setAttribute('aria-label', `주사위 눈 ${value}`);
      box.classList.remove('off');
      state = 'ask';
    }, 110);
  };
  box.onclick = e => {
    const b = e.target.closest('.opt');
    if (!b || state !== 'ask') return;
    if (+b.dataset.v !== value) { shake(b); onAnswer(false); return; }
    state = 'end';
    b.classList.add('done');
    onAnswer(true);
  };
  return {
    hint: on => {
      d.classList.toggle('hl', on && state === 'ready');
      box.querySelectorAll('.opt').forEach(b => b.classList.toggle('hl', on && state === 'ask' && +b.dataset.v === value));
    },
  };
}
