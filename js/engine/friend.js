// 16 자음 친구 소개: 자음을 누르면 이름을 들려주고 그림 3개가 튀어나온다. 그림을 다 눌러 들으면 끝 (오답 없음)
// round = { jamo, name, items: [[낱말, 그림] x3] }
import { say } from '../core/voice.js';
import { sfx } from '../core/sound.js';

export const lines = r => [`${r.name}!`, ...r.items.map(i => i[0])];

export function mount(el, round, onAnswer) {
  el.innerHTML = `<div class="fr"><button class="who" aria-label="${round.name}">${round.jamo}<span>👀</span></button>
    <div class="pals">${round.items.map(([w, pic]) => `<button class="pal" aria-label="${w}"><span>${pic}</span><b>${w}</b></button>`).join('')}</div></div>`;
  const root = el.firstElementChild, pals = [...root.querySelectorAll('.pal')];
  let left = pals.length, hinting = false;
  const light = () => {
    const next = root.classList.contains('open') ? pals.find(p => !p.classList.contains('done')) : root.querySelector('.who');
    root.querySelectorAll('button').forEach(b => b.classList.toggle('hl', hinting && b === next));
  };
  root.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('who')) { root.classList.add('open'); sfx.note('E'); say(`${round.name}!`); return light(); }
    say(b.getAttribute('aria-label'));
    if (b.classList.contains('done')) return;
    b.classList.add('done');
    light();
    // 마지막 낱말을 읽고 나서 넘어간다
    if (--left === 0) setTimeout(() => { if (el.isConnected) onAnswer(true); }, 1200);
  };
  return { hint: on => { hinting = on; light(); } };
}
