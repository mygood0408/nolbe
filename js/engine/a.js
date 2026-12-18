// 엔진 A · 터치 선택: 보기 중 정답을 누른다. target이 있으면 견본 그림을 먼저 보여 준다.
import { shuffle, shake } from './util.js';

export function mount(el, round, onAnswer) {
  const items = shuffle(round.items);
  el.innerHTML = `<div class="ea">
    ${round.target ? `<div class="target" aria-label="견본">${round.target}</div><div class="arrow">➜</div>` : ''}
    <div class="opts">${items.map((it, i) =>
      `<button class="opt" data-i="${i}" aria-label="${it.label ?? ''}">${it.pic}</button>`).join('')}</div></div>`;
  el.onclick = e => {
    const b = e.target.closest('.opt');
    if (!b) return;
    const ok = !!items[b.dataset.i].answer;
    if (!ok) shake(b);
    onAnswer(ok);
  };
  return {
    hint: on => el.querySelectorAll('.opt').forEach((b, i) => b.classList.toggle('hl', on && !!items[i].answer)),
  };
}
