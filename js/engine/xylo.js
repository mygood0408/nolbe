// 맞춤 게임 5 · 소리 따라치기: 실로폰이 들려준 소리를 같은 순서로 친다. round.notes = ['C', 'E', ...]
// 틀리면 처음부터 다시 들려준다.
import { shake } from './util.js';
import { sfx } from '../core/sound.js';

const BARS = [['C', '도'], ['D', '레'], ['E', '미'], ['G', '솔'], ['A', '라']];
const wait = ms => new Promise(r => setTimeout(r, ms));

export function mount(el, round, onAnswer) {
  el.innerHTML = `<div class="ex">${BARS.map(([n, s]) => `<button class="bar" data-n="${n}" aria-label="${s}"><b>${s}</b></button>`).join('')}</div>`;
  const root = el.firstElementChild, bar = n => root.querySelector(`[data-n="${n}"]`);
  let pos = 0, mode = 'free', turn = 0; // free: 들려주기 전, play: 들려주는 중, listen: 아이 차례

  function ring(n) {
    sfx.note(n);
    const b = bar(n);
    b.classList.remove('ring');
    void b.offsetWidth;
    b.classList.add('ring');
  }
  async function start() {
    const t = ++turn;
    mode = 'play';
    pos = 0;
    root.classList.add('busy');
    for (const n of round.notes) {
      await wait(650);
      if (t !== turn || !root.isConnected) return;
      ring(n);
    }
    await wait(500);
    if (t !== turn) return;
    mode = 'listen';
    root.classList.remove('busy');
  }
  root.onpointerdown = async e => {
    const b = e.target.closest('.bar');
    if (!b || mode === 'play' || mode === 'end') return;
    ring(b.dataset.n);
    if (mode === 'free') return;
    if (b.dataset.n !== round.notes[pos]) {
      shake(b);
      onAnswer(false);
      mode = 'play';
      const t = ++turn;
      await wait(1900); // 안내 음성이 끝난 뒤 다시 들려준다
      if (t === turn && root.isConnected) start();
      return;
    }
    if (++pos === round.notes.length) { mode = 'end'; turn++; setTimeout(() => onAnswer(true), 350); }
  };
  return { start, hint: on => BARS.forEach(([n]) => bar(n).classList.toggle('hl', on && n === round.notes[pos])) };
}
