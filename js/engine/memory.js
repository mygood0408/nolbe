// 맞춤 게임 21 · 카드 뒤집기: 두 장씩 뒤집어 같은 그림을 찾는다.
// 처음엔 어디 있는지 모르니 몇 번 틀리는 건 당연하다. 짝이 안 맞은 횟수가 (짝 수 × 2)를 넘을 때 한 번만 오답으로 센다.
import { shuffle } from './util.js';
import { sfx } from '../core/sound.js';

export function mount(el, round, onAnswer) {
  const cards = shuffle([...round.pics, ...round.pics]);
  el.innerHTML = `<div class="em n${cards.length}">${cards.map((_, i) =>
    `<button class="flipc" data-i="${i}" aria-label="${i + 1}번 카드"><span class="in"><span class="bk">?</span><span class="ft">${cards[i]}</span></span></button>`).join('')}</div>`;
  const nodes = [...el.querySelectorAll('.flipc')];
  let first = null, lock = false, left = round.pics.length, miss = 0;

  el.onclick = e => {
    const b = e.target.closest('.flipc:not(.up)');
    if (!b || lock) return;
    b.classList.add('up');
    if (!first) { first = b; sfx.note('C'); return; }
    const a = first;
    first = null;
    if (cards[a.dataset.i] === cards[b.dataset.i]) {
      a.classList.add('done');
      b.classList.add('done');
      if (--left === 0) { round.score = round.pics.length / (round.pics.length + miss); onAnswer(true); } else sfx.note('G');
      return;
    }
    lock = true;
    sfx.note('D');
    if (++miss === round.pics.length * 2 + 1) onAnswer(false);
    setTimeout(() => { a.classList.remove('up'); b.classList.remove('up'); lock = false; }, 1000);
  };
  return { hint: on => nodes.forEach(n => n.classList.toggle('peek', on)) };
}
