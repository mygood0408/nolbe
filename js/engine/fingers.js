// 37번 손가락 놀이 (A · 두 손 나란히). 손가락을 펴면서 센다.
// round = { target: 만들 수, both?: true면 두 손을 다 써야 함(가르기) }
// 맞는 모양으로 잠깐 머물면 정답. 세는 도중에 지나가는 것은 정답으로 치지 않는다.
import { sfx } from '../core/sound.js';
import { say, LINES } from '../core/voice.js';

const HOLD = 1500;
const WORD = ['', ...LINES.count.map(w => w.slice(0, -1))];
const praise = (n, left, right) => left === undefined ? `손가락 ${WORD[n]}! 잘 폈어!` : `${WORD[left]}, ${WORD[right]}. 모두 ${WORD[n]}!`;
// 녹음할 문장 (tools/lines.mjs). 두 손을 쓰는 판은 한 손에 1~5개
export const lines = ({ target: n, both }) => !both ? [praise(n)]
  : [1, 2, 3, 4, 5].filter(l => n - l >= 1 && n - l <= 5).map(l => praise(n, l, n - l));
// 손 그림은 손바닥이 보이고 엄지가 왼쪽인 손 하나. 왼손(h0)은 좌우로 뒤집어 엄지가 가운데로 오게 한다.
// 손가락 순서 = 세는 순서(검지, 중지, 약지, 새끼, 엄지). open·shut = [뿌리, 휘는 점, 끝, 뿌리 굵기, 끝 굵기]
const FINGERS = [
  { open: [[182, 240], [173, 172], [166, 102], 58, 46], shut: [[184, 208], [186, 232], [190, 250], 50, 46] },
  { open: [[235, 236], [234, 160], [236, 82], 60, 48], shut: [[237, 204], [238, 230], [238, 250], 52, 48] },
  { open: [[286, 240], [293, 172], [303, 100], 58, 46], shut: [[287, 208], [286, 232], [284, 250], 50, 46] },
  { open: [[323, 256], [341, 200], [357, 146], 50, 40], shut: [[329, 224], [327, 240], [324, 254], 42, 38] },
  { open: [[212, 310], [138, 280], [104, 210], 82, 48], shut: [[176, 300], [214, 286], [270, 254], 68, 40] },
];

// 굵기가 점점 가늘어지고 끝이 둥근 손가락. 편 손가락은 뿌리 쪽 선을 긋지 않아 손바닥과 이어져 보이고,
// 접은 손가락(round)은 마디가 보이도록 뿌리 쪽도 둥글게 닫는다.
function limb([b, c, t, wb, wt], round) {
  const side = (p, q, w, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(p[1] - q[1]) / d * w / 2 * k, (q[0] - p[0]) / d * w / 2 * k]; };
  const at = (p, [x, y]) => `${(p[0] + x).toFixed(1)} ${(p[1] + y).toFixed(1)}`;
  const wm = (wb + wt) / 2;
  return `M${at(b, side(b, c, wb, 1))} Q${at(c, side(b, t, wm, 1))} ${at(t, side(c, t, wt, 1))} A${wt / 2} ${wt / 2} 0 0 0 ${at(t, side(c, t, wt, -1))} Q${at(c, side(b, t, wm, -1))} ${at(b, side(b, c, wb, -1))}${round ? ` A${wb / 2} ${wb / 2} 0 0 0 ${at(b, side(b, c, wb, 1))} Z` : ''}`;
}

// 35번 "손가락 보기": n개를 편 두 손 그림 (왼손부터)
export function show(n) {
  const box = document.createElement('div');
  box.innerHTML = hand(0) + hand(1);
  [...box.querySelectorAll('.finger')].slice(0, n).forEach((f, i) => { f.classList.add('up'); f.querySelector('text').textContent = i + 1; });
  return box.innerHTML;
}

function hand(h) {
  const x = v => (h ? v : 440 - v); // 글자(점 번호)는 뒤집히면 안 되므로 좌표를 직접 뒤집는다
  const m = ([a, b]) => [x(a), b];
  const flip = ([b, c, t, wb, wt]) => [m(b), m(c), m(t), wb, wt];
  const on = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const finger = ({ open, shut }, i) => {
    const o = flip(open), [b, , t, wb, wt] = o, [sb, , st, , swt] = flip(shut);
    // 마디 주름 두 줄
    const crease = i === 4 ? '' : [.36, .66].map(k => {
      const [cx, cy] = on(b, t, k), w = (wb + (wt - wb) * k) * .26;
      return `<path class="crease" d="M${cx - w} ${cy} q${w} ${w * .5} ${w * 2} 0"/>`;
    }).join('');
    const [nx, ny] = on(sb, st, .86), turn = Math.atan2(st[1] - sb[1], st[0] - sb[0]) * 180 / Math.PI - 90;
    return `<g class="finger" role="button" aria-label="손가락">
      <line class="hit" x1="${b[0]}" y1="${b[1]}" x2="${t[0]}" y2="${t[1]}"/>
      <g class="open"><path class="skin" d="${limb(o)}"/>${crease}</g>
      <g class="shut"><path class="skin" d="${limb(flip(shut), true)}"/><ellipse class="nail" cx="${nx}" cy="${ny}" rx="${swt * .27}" ry="${swt * .34}" transform="rotate(${turn} ${nx} ${ny})"/></g>
      <text x="${t[0]}" y="${t[1] + 14}"></text></g>`;
  };
  return `<svg class="hand h${h}" viewBox="0 0 440 400">
    <path class="skin" d="M${x(158)} 214 C${x(150)} 262 ${x(156)} 300 ${x(188)} 338 Q${x(196)} 362 ${x(192)} 398 L${x(316)} 398 Q${x(312)} 360 ${x(322)} 336 C${x(344)} 306 ${x(350)} 270 ${x(348)} 232 Q${x(280)} 190 ${x(158)} 214 Z"/>
    <path class="crease" d="M${x(178)} 268 Q${x(232)} 270 ${x(262)} 250 Q${x(296)} 234 ${x(336)} 248 M${x(184)} 272 Q${x(236)} 300 ${x(248)} 372 M${x(208)} 362 Q${x(254)} 374 ${x(300)} 360"/>
    ${FINGERS.map(finger).join('')}</svg>`;
}

export function mount(el, round, onAnswer) {
  const sum = round.add ? `${round.add[0]} + ${round.add[1]}` : round.take ? `${round.take[0]} − ${round.take[1]}` : '';
  el.innerHTML = `<div class="eh"><div class="n${sum ? ' eq' : ''}">${sum ? `${sum} = <b>?</b>` : round.target}</div>${hand(0)}${hand(1)}</div>`;
  const root = el.firstElementChild;
  const all = [...root.querySelectorAll('.finger')];
  const up = () => all.filter(f => f.classList.contains('up'));
  let timer, done = false, hinting = false;

  function mark() {
    const n = up().length;
    let left = hinting ? round.target - n : 0;
    all.forEach(f => f.classList.toggle('hl', !f.classList.contains('up') && left-- > 0));
  }

  // 빼기는 처음 수만큼 펴 놓고 시작한다
  all.slice(0, round.take?.[0] ?? 0).forEach((o, i) => { o.classList.add('up'); o.dataset.n = i + 1; o.querySelector('text').textContent = i + 1; });

  root.onclick = e => {
    const f = e.target.closest('.finger');
    if (!f || done) return;
    clearTimeout(timer);
    const opened = f.classList.toggle('up');
    // 편 순서대로 점 번호를 다시 매긴다
    if (!opened) {
      const gone = +f.dataset.n;
      delete f.dataset.n;
      f.querySelector('text').textContent = '';
      up().forEach(o => { if (+o.dataset.n > gone) o.querySelector('text').textContent = --o.dataset.n; });
    } else {
      f.dataset.n = up().length;
      f.querySelector('text').textContent = f.dataset.n;
      sfx.note('E');
      say(LINES.count[f.dataset.n - 1]);
    }
    mark();
    const hands = [0, 1].map(h => root.querySelectorAll(`.h${h} .up`).length);
    if (up().length !== round.target || (round.both && !hands.every(Boolean))) return;
    timer = setTimeout(() => {
      if (!root.isConnected) return;
      done = true;
      if (sum) root.querySelector('.eq b').textContent = round.target;
      round.praise = { say: round.both ? praise(round.target, ...hands) : praise(round.target) };
      onAnswer(true);
    }, HOLD);
  };

  return { hint: on => { hinting = on; mark(); } };
}
