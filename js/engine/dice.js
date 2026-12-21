// 맞춤 게임 15 · 주사위 말판: 주사위를 굴려 나온 수만큼 다음 칸을 하나씩 눌러 집까지 간다. 곰과 차례를 바꾼다.
// round.values = 나올 수 있는 눈. 다음 칸이 아닌 칸을 누르면 오답
import { pickOne, shake } from './util.js';
import { sfx } from '../core/sound.js';
import { say, LINES } from '../core/voice.js';

export const MY_TURN = '네 차례야!', BEAR_TURN = '곰 차례야!';
export const lines = () => [MY_TURN, BEAR_TURN];

const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const die = v => Array.from({ length: 9 }, (_, i) => `<i${PIPS[v].includes(i + 1) ? ' class="on"' : ''}></i>`).join('');
// 출발(0) → 집(11)까지 꼬불꼬불한 길의 칸 가운데
const PATH = [[90, 500], [240, 500], [390, 500], [540, 460], [650, 350], [520, 270], [370, 250], [220, 220], [180, 90], [340, 60], [500, 80], [670, 90]];
const HOME = PATH.length - 1;

export function mount(el, round, onAnswer) {
  el.innerHTML = `<div class="board">${PATH.map(([x, y], i) =>
    `<button class="sq s${i % 5}" data-i="${i}" style="left:${x}px;top:${y}px" aria-label="${i === 0 ? '출발' : i === HOME ? '집' : i + '번 칸'}">${i === 0 ? '🚩' : i === HOME ? '🏠' : i}</button>`).join('')}
    <span class="man me">🧒</span><span class="man bear">🐻</span>
    <button class="die" aria-label="주사위 굴리기">${die(6)}</button></div>`;
  const b = el.firstElementChild, d = b.querySelector('.die'), sq = [...b.querySelectorAll('.sq')];
  let me = 0, bear = 0, goal = 0, step = 0, state = 'ready', right = 0, miss = 0, hinting = false;

  const place = (who, i) => {
    const [x, y] = PATH[i], n = b.querySelector('.' + who);
    n.style.left = x + (who === 'me' ? -28 : 28) + 'px';
    n.style.top = y - 46 + 'px';
  };
  const light = () => {
    d.classList.toggle('hl', hinting && state === 'ready');
    sq.forEach((s, i) => s.classList.toggle('hl', hinting && state === 'walk' && i === me + 1));
  };
  const roll = then => {
    const v = pickOne(round.values);
    d.classList.add('roll');
    let n = 0;
    const timer = setInterval(() => {
      if (!el.isConnected) return clearInterval(timer);
      n++;
      d.innerHTML = die(n < 8 ? 1 + n % 6 : v);
      if (n < 8) { if (n % 2) sfx.note(pickOne(['C', 'D', 'E'])); return; }
      clearInterval(timer);
      d.classList.remove('roll');
      d.setAttribute('aria-label', `주사위 눈 ${v}`);
      then(v);
    }, 110);
  };
  const later = (fn, ms) => setTimeout(() => { if (el.isConnected) fn(); }, ms);
  function bearTurn() {
    state = 'bear';
    b.classList.add('bearturn');
    say(BEAR_TURN);
    later(() => roll(v => {
      // 곰은 집 바로 앞에서 기다린다 (지는 일이 없게)
      const to = Math.min(bear + v, HOME - 1);
      const hop = () => {
        if (bear < to) { place('bear', ++bear); sfx.note('C'); return later(hop, 500); }
        later(() => { b.classList.remove('bearturn'); state = 'ready'; say(MY_TURN); light(); }, 500);
      };
      hop();
    }), 900);
  }

  d.onclick = () => {
    if (state !== 'ready') return;
    state = 'roll';
    light();
    roll(v => { goal = Math.min(me + v, HOME); step = 0; state = 'walk'; light(); });
  };
  b.addEventListener('click', e => {
    const s = e.target.closest('.sq');
    if (!s || state !== 'walk') return;
    if (+s.dataset.i !== me + 1) { miss++; shake(s); onAnswer(false); return; }
    place('me', ++me);
    right++;
    say(LINES.count[step++]);
    if (me === HOME) { state = 'end'; round.score = right / (right + miss); light(); later(() => onAnswer(true), 700); return; }
    if (me === goal) later(bearTurn, 900);
    light();
  });
  place('me', 0);
  place('bear', 0);
  return { hint: on => { hinting = on; light(); } };
}
