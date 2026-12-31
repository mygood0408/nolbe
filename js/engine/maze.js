// 엔진 · 길 미로 탈출: 손가락으로 토끼를 끌어 길을 따라 당근까지 간다. 벽은 지나갈 수 없고(틀림 없음), 막다른 길은 되돌아 나온다.
// round = { cols, rows }. 미로는 할 때마다 새로 만든다.
import { sfx } from '../core/sound.js';
import { point } from './util.js';

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 위 오른쪽 아래 왼쪽
const mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);

// 깊이 우선으로 길을 판다 (모든 칸이 이어지고 길이 하나뿐인 미로). open[칸][방향] = 지나갈 수 있음
export function make(cols, rows) {
  const open = Array.from({ length: cols * rows }, () => [false, false, false, false]);
  const seen = new Set([0]), stack = [0];
  while (stack.length) {
    const c = stack.at(-1), x = c % cols, y = Math.floor(c / cols);
    const next = mix([0, 1, 2, 3]).find(d => {
      const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(ny * cols + nx);
    });
    if (next === undefined) { stack.pop(); continue; }
    const n = (y + DIRS[next][1]) * cols + x + DIRS[next][0];
    open[c][next] = open[n][(next + 2) % 4] = true;
    seen.add(n); stack.push(n);
  }
  return open;
}

// 시작 칸에서 도착 칸까지 가는 칸 목록 (너비 우선)
export function route(open, cols, from, to) {
  const prev = new Map([[from, -1]]), q = [from];
  while (q.length) {
    const c = q.shift();
    if (c === to) break;
    DIRS.forEach(([dx, dy], d) => {
      const n = (Math.floor(c / cols) + dy) * cols + c % cols + dx;
      if (open[c][d] && !prev.has(n)) { prev.set(n, c); q.push(n); }
    });
  }
  const out = [];
  for (let c = to; c !== -1; c = prev.get(c)) out.unshift(c);
  return out;
}

export function mount(el, round, onAnswer) {
  const { cols, rows } = round, open = make(cols, rows), goal = cols * rows - 1;
  let at = 0, drag = false, hintN = 0;
  const trail = [0];
  el.innerHTML = '<svg class="em"></svg>';
  const svg = el.firstElementChild;
  let s, ox, oy;
  const mid = c => [ox + (c % cols + .5) * s, oy + (Math.floor(c / cols) + .5) * s];

  function draw() {
    const walls = [];
    for (let c = 0; c < cols * rows; c++) {
      const x = ox + (c % cols) * s, y = oy + Math.floor(c / cols) * s;
      if (!open[c][0]) walls.push(`M${x} ${y}h${s}`);
      if (!open[c][3]) walls.push(`M${x} ${y}v${s}`);
      if (c % cols === cols - 1) walls.push(`M${x + s} ${y}v${s}`);
      if (c >= cols * (rows - 1)) walls.push(`M${x} ${y + s}h${s}`);
    }
    const rest = route(open, cols, at, goal), pts = c => mid(c).join(',');
    const [gx, gy] = mid(goal), [hx, hy] = mid(at);
    svg.innerHTML = `<rect class="floor" x="${ox}" y="${oy}" width="${cols * s}" height="${rows * s}" rx="${s * .2}"/>`
      + `<path class="wall" stroke-width="${Math.max(8, s * .12)}" d="${walls.join('')}"/>`
      + `<polyline class="trail" stroke-width="${s * .22}" points="${trail.map(pts).join(' ')}"/>`
      + (hintN ? `<polyline class="flow" stroke-width="${s * .12}" points="${rest.slice(0, hintN > 1 ? undefined : 7).map(pts).join(' ')}"/>` : '')
      + `<text class="goal" x="${gx}" y="${gy}" font-size="${s * .7}">🥕</text><text class="me" x="${hx}" y="${hy}" font-size="${s * .78}">🐰</text>`;
  }

  function layout() {
    const W = el.offsetWidth, H = el.offsetHeight;
    s = Math.floor(Math.min((W - 60) / cols, (H - 130) / rows));
    ox = (W - s * cols) / 2; oy = 24;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    draw();
  }

  // 손가락이 있는 칸이 토끼 옆 칸이고 길이 뚫려 있으면 한 칸 간다 (빠르게 끌어도 한 칸씩 따라온다)
  function move(e) {
    const [px, py] = point(el, e);
    for (let n = 0; n < 4; n++) {
      const tx = Math.floor((px - ox) / s), ty = Math.floor((py - oy) / s);
      if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) return;
      const to = ty * cols + tx, d = DIRS.findIndex(([dx, dy]) => (at % cols) + dx === tx && Math.floor(at / cols) + dy === ty);
      if (to === at || d < 0 || !open[at][d]) return;
      const back = trail.at(-2) === to;
      if (back) trail.pop(); else trail.push(to);
      at = to;
      sfx.note('CDEGA'[at % 5]);
      draw();
      if (at === goal) { drag = false; onAnswer(true); return; }
    }
  }

  svg.onpointerdown = e => {
    const [px, py] = point(el, e), [mx, my] = mid(at);
    if (Math.hypot(px - mx, py - my) > s * .9) return; // 토끼를 잡아야 끌린다
    svg.setPointerCapture(e.pointerId);
    drag = true;
  };
  svg.onpointermove = e => { if (drag) move(e); };
  svg.onpointerup = svg.onpointercancel = () => { drag = false; };

  layout();
  const ro = new ResizeObserver(() => (svg.isConnected ? layout() : ro.disconnect()));
  ro.observe(el);
  // 힌트: 처음엔 앞으로 몇 칸, 또 누르면 당근까지 가는 길 전부
  return { hint: (on, step = 1) => { if (on) { hintN = step; draw(); } } };
}
