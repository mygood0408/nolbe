// 엔진 D · 점잇기: 1부터 차례로 점을 누르거나 손가락으로 이어 그린다.
// 다음 점이 아닌 (아직 안 이은) 점을 누르면 오답. 끝까지 이으면 그림에 색이 찬다.
// round.box = [x, y, 너비, 높이(없으면 너비)] (게임 영역 좌표), round.dots = 0~100 좌표, round.closed = 마지막 점에서 1번으로 닫기
import { point, shake } from './util.js';
import { sfx } from '../core/sound.js';

const R = 34, HIT = 60; // 점 반지름, 판정 반경
const NOTES = ['C', 'D', 'E', 'G', 'A'];

export function mount(el, round, onAnswer) {
  const [bx, by, w, h = w] = round.box;
  const pts = round.dots.map(([x, y]) => [bx + x * w / 100, by + y * h / 100]);
  const W = el.offsetWidth, H = el.offsetHeight;
  el.innerHTML = `<svg class="ed" viewBox="0 0 ${W} ${H}">
    <polygon class="fill" points="" fill="${round.color ?? '#FFD54F'}"/>
    <polyline class="path" points=""/><line class="band" visibility="hidden"/>
    ${pts.map(([x, y], i) => `<g class="dot" data-i="${i}"><circle cx="${x}" cy="${y}" r="${R}"/>
      <text x="${x}" y="${y}" dy=".35em">${i + 1}</text></g>`).join('')}</svg>`;
  const svg = el.firstElementChild, $ = q => svg.querySelector(q);
  const dots = [...svg.querySelectorAll('.dot')];
  let n = 0, drawing = false;

  const hit = p => {
    let best = -1, d = HIT;
    pts.forEach(([x, y], i) => { const g = Math.hypot(p[0] - x, p[1] - y); if (g <= d) { d = g; best = i; } });
    return best;
  };
  const band = (p) => {
    const l = $('.band');
    if (!p || n === 0) return l.setAttribute('visibility', 'hidden');
    const [x, y] = pts[n - 1];
    Object.entries({ x1: x, y1: y, x2: p[0], y2: p[1] }).forEach(([k, v]) => l.setAttribute(k, v));
    l.setAttribute('visibility', 'visible');
  };
  function connect() {
    dots[n].classList.add('on');
    n++;
    const done = n === pts.length;
    const line = pts.slice(0, n).concat(done && round.closed ? [pts[0]] : []);
    $('.path').setAttribute('points', line.join(' '));
    if (!done) { sfx.note(NOTES[(n - 1) % NOTES.length]); return; }
    drawing = false;
    band(null);
    $('.fill').setAttribute('points', pts.join(' '));
    svg.classList.add('done');
    onAnswer(true);
  }

  svg.onpointerdown = e => {
    if (n === pts.length) return;
    const p = point(el, e), i = hit(p);
    if (i < 0 || i < n - 1) return; // 이미 이은 점은 무시
    if (i === n) connect();
    else if (i > n) { shake(dots[i]); onAnswer(false); return; }
    if (n === pts.length) return;
    drawing = true;
    svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove = e => {
    if (!drawing) return;
    const p = point(el, e);
    if (hit(p) === n) connect();
    if (drawing) band(p);
  };
  svg.onpointerup = svg.onpointercancel = () => { drawing = false; band(null); };

  return { hint: on => dots.forEach((d, i) => d.classList.toggle('hl', on && i === n)) };
}
