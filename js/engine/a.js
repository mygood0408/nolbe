// 엔진 A · 터치 선택: 보기 중 정답을 누른다. 정답이 여럿이면 다 찾아야 끝난다.
// round.target = 견본(그림이나 글자), shadow = 보기를 그림자로, swim = 보기가 물고기에 실려 헤엄침
// item = { pic, word?, count?(그림을 그 수만큼), friend?(맞히면 뒤집혀 나오는 그림), friendWord?, answer? }
import { shuffle, shake } from './util.js';
import { sfx } from '../core/sound.js';

const FISH = `<svg viewBox="0 0 240 140" aria-hidden="true"><path d="M6 24 L64 70 L6 116 Q26 70 6 24 Z"/><ellipse cx="140" cy="70" rx="96" ry="64"/><circle class="eye" cx="217" cy="52" r="6"/></svg>`;

const face = (it, round) => it.count
  ? `<span class="grp">${`<i>${it.pic}</i>`.repeat(it.count)}</span>`
  : `<span class="pic${round.shadow ? ' shadow' : ''}">${it.pic}</span>${it.word ? `<b>${it.word}</b>` : ''}`;

export function mount(el, round, onAnswer) {
  const items = shuffle(round.items);
  const kind = round.swim ? ' swim' : items[0].count ? ' groups' : '';
  el.innerHTML = `<div class="ea${kind}">
    ${round.target ? `<div class="target" aria-label="견본">${round.target}</div><div class="arrow">➜</div>` : ''}
    <div class="opts">${items.map((it, i) =>
      `<button class="opt" data-i="${i}" aria-label="${it.label ?? it.word ?? it.pic}">${round.swim ? FISH : ''}${face(it, round)}</button>`).join('')}</div></div>`;
  const opts = [...el.querySelectorAll('.opt')];
  let left = items.filter(it => it.answer).length;

  el.onclick = e => {
    const b = e.target.closest('.opt:not(.done)');
    if (!b) return;
    const it = items[b.dataset.i];
    if (!it.answer) { shake(b); onAnswer(false); return; }
    b.classList.add('done');
    if (it.friend) {
      b.classList.add('flip'); // 카드가 반쯤 돌아갔을 때 앞면을 친구 그림으로 바꾼다
      setTimeout(() => { b.innerHTML = `<span class="pic">${it.friend}</span><b>${it.friendWord}</b>`; }, 250);
    }
    if (--left === 0) onAnswer(true); else sfx.note('E');
  };
  return {
    hint: on => opts.forEach((b, i) => b.classList.toggle('hl', on && !!items[i].answer && !b.classList.contains('done'))),
  };
}
