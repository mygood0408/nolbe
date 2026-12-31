// 엔진 A · 터치 선택: 보기 중 정답을 누른다. 정답이 여럿이면 다 찾아야 끝난다.
// round.target = 견본(그림이나 글자), shadow = 보기를 그림자로
// item = { pic, word?, count?(그림을 그 수만큼), friend?(맞히면 뒤집혀 나오는 그림), friendWord?, answer? }
import { shuffle, shake } from './util.js';
import { sfx } from '../core/sound.js';

const face = (it, round) => it.count
  ? `<span class="grp">${`<i>${it.pic}</i>`.repeat(it.count)}</span>`
  : `<span class="pic${round.shadow ? ' shadow' : ''}">${it.pic}</span>${it.word ? `<b>${it.word}</b>` : ''}`;

export function mount(el, round, onAnswer) {
  const items = shuffle(round.items);
  const kind = items[0].count ? ' groups' : '';
  const total = items.filter(it => it.answer).length;
  // round.count: 힌트로 정답이 몇 개인지 견본 카드 바로 밑에 보여 준다
  el.innerHTML = `<div class="ea${kind}${round.same ? ' same' : ''}">
    ${round.target ? `<div class="target" aria-label="견본">${round.target}${round.count ? `<div class="cnt" hidden aria-label="정답 ${total}개">${'⭐'.repeat(total)}<small>정답 ${total}개</small></div>` : ''}</div><div class="arrow">➜</div>` : ''}
    <div class="opts">${items.map((it, i) =>
      `<button class="opt" data-i="${i}" aria-label="${it.label ?? it.word ?? it.pic}">${face(it, round)}</button>`).join('')}</div></div>`;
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
    // 힌트: round.lead번(없으면 개수 표시가 있으면 1번, 없으면 0번)까지는 말로만 알려 주고, 그다음 누를 때 정답 카드를 강조한다
    hint(on, step = 1) {
      const cnt = el.querySelector('.cnt');
      if (cnt && on) cnt.hidden = false;
      opts.forEach((b, i) => b.classList.toggle('hl', on && step > (round.lead ?? (cnt ? 1 : 0)) && !!items[i].answer && !b.classList.contains('done')));
    },
  };
}
