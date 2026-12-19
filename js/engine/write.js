// 엔진 D(획) · 한글 따라 쓰기: 회색 길을 획순대로 손가락으로 따라간다. 손을 떼도 이어서 쓸 수 있고 오답은 없다.
// round = { step, pick: [글자나 낱말...] } 또는 { step, name: true, pick: [이름이 없을 때 쓸 낱말] }
import { point, pickOne, split } from './util.js';
import { strokes, NAME } from './jamo.js';
import { sfx } from '../core/sound.js';
import { get } from '../core/store.js';

const STEP = 8; // 300칸 기준 점 간격
const NOTES = ['C', 'D', 'E', 'G', 'A'];

const eul = w => (split(w.at(-1))?.[2] ? '을' : '를');

// 판을 시작할 때 이번에 쓸 글자를 고르고 안내 문장을 만든다
export function prepare(round) {
  const name = round.name ? [...get('app.childName', '')].filter(split).slice(0, 4).join('') : '';
  const text = name || pickOne(round.pick);
  return { ...round, text, ...(name
    ? { ...phrases(text), prompt: { say: `내 이름 ${text}${eul(text)} 써 볼까?`, voice: NAME_ASK }, praise: { say: `${text}! 잘 썼어!`, voice: NAME_DONE } }
    : phrases(text)) };
}

// 녹음이 있는 이름 없는 문장 (이름은 기기에서 정하므로 미리 녹음할 수 없다)
export const NAME_ASK = '내 이름을 써 볼까?', NAME_DONE = '이름을 잘 썼어!';
export function phrases(text) {
  const read = NAME[text] ?? text;
  return { prompt: { say: `${read}${eul(read)} 따라 써 볼까?` }, hint: { say: '초록 동그라미에서 시작해서 화살표 쪽으로 가 봐.' }, praise: { say: `${read}! 잘 썼어!` } };
}

// 꺾은선을 STEP 간격의 점으로
function sample(line) {
  const out = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP));
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}

export function mount(el, round, onAnswer) {
  const chars = [...round.text];
  const lines = chars.flatMap((ch, c) => strokes(ch).map(s => ({ c, pts: sample(s) })));
  let si = 0, idx = 0, drawing = false, hinting = false, cell, ox, oy;

  el.innerHTML = '<svg class="ew"></svg>';
  const svg = el.firstElementChild;
  const px = (c, [x, y]) => [ox + c * (cell + 12) + x * cell / 300, oy + y * cell / 300];
  const str = (l, pts) => pts.map(p => px(l.c, p).map(v => v.toFixed(1)).join(',')).join(' ');

  function draw() {
    const l = lines[si], w = cell * .075;
    const arrow = () => {
      const a = px(l.c, l.pts[idx]), b = px(l.c, l.pts[Math.min(idx + 5, l.pts.length - 1)]);
      const t = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      return `<g class="go${hinting ? ' hl' : ''}" transform="translate(${a}) rotate(${t})"><circle r="${w * .95}"/><path d="M${-w * .35} ${-w * .45} L${w * .45} 0 L${-w * .35} ${w * .45}"/></g>`;
    };
    svg.innerHTML = chars.map((_, c) => {
      const [x, y] = px(c, [0, 0]);
      return `<rect class="cell${l && l.c === c ? ' on' : ''}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="24"/>`;
    }).join('')
      + lines.map(q => `<polyline class="road" stroke-width="${w * 1.5}" points="${str(q, q.pts)}"/>`).join('')
      + lines.slice(0, si).map(q => `<polyline class="ink" stroke-width="${w}" points="${str(q, q.pts)}"/>`).join('')
      + (l ? (idx ? `<polyline class="ink" stroke-width="${w}" points="${str(l, l.pts.slice(0, idx + 1))}"/>` : '') + arrow() : '');
  }

  // 가로는 말풍선 위 윗줄(높이 284), 세로는 넓은 위쪽을 쓴다. 화면을 돌려도 쓰던 곳부터 이어진다.
  function layout() {
    const W = el.offsetWidth, H = el.offsetHeight, n = chars.length, port = H > W;
    cell = Math.min(port ? 560 : 284, (W - 80 - 12 * (n - 1)) / n);
    ox = (W - n * cell - 12 * (n - 1)) / 2;
    oy = port ? 40 + (720 - cell) / 2 : 40;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    draw();
  }

  function follow(e) {
    const l = lines[si], p = point(el, e);
    const closed = Math.hypot(l.pts[0][0] - l.pts.at(-1)[0], l.pts[0][1] - l.pts.at(-1)[1]) < 1;
    // 손가락 굵기만큼 봐준다. 동그라미는 한 번 누른 것만으로 다 채워지지 않게 크기에 맞춰 줄인다
    const size = Math.max(...l.pts.map(q => q[1])) - Math.min(...l.pts.map(q => q[1]));
    let tol = Math.max(28, Math.min(48, cell * .14));
    if (closed) tol = Math.min(tol, size * cell / 300 * .55);
    const near = q => { const [x, y] = px(l.c, q); return Math.hypot(p[0] - x, p[1] - y) < tol; };
    if (!near(l.pts[idx])) return false;
    while (idx < l.pts.length - 1 && near(l.pts[idx + 1])) idx++;
    if (idx === l.pts.length - 1) {
      drawing = false; // 다음 획은 손을 떼고 새로 시작한다
      si++; idx = 0;
      if (si === lines.length) { draw(); onAnswer(true); return true; }
      sfx.note(NOTES[(si - 1) % NOTES.length]);
    }
    draw();
    return true;
  }

  svg.onpointerdown = e => {
    if (si === lines.length) return;
    svg.setPointerCapture(e.pointerId);
    drawing = true;
    if (!follow(e)) drawing = false;
  };
  svg.onpointermove = e => { if (drawing) follow(e); };
  svg.onpointerup = svg.onpointercancel = () => { drawing = false; };

  layout();
  const ro = new ResizeObserver(() => (svg.isConnected ? layout() : ro.disconnect()));
  ro.observe(el);
  return { hint: on => { hinting = on; draw(); } };
}
