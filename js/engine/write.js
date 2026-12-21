// 엔진 D(획) · 한글 따라 쓰기: 회색 길을 획순대로 손가락으로 따라간다. 손을 떼도 이어서 쓸 수 있고 오답은 없다.
// round = { step, pick: [글자나 낱말...] } 또는 { step, name: true, pick: [이름이 없을 때 쓸 낱말] }
import { point, pickOne, split } from './util.js';
import { strokes, NAME } from './jamo.js';
import { sfx } from '../core/sound.js';
import { get } from '../core/store.js';
import { say } from '../core/voice.js';
import { START_HERE } from '../core/hangul.js';

const STEP = 8; // 300칸 기준 점 간격
const NOTES = ['C', 'D', 'E', 'G', 'A'];

const eul = w => (split(w.at(-1))?.[2] ? '을' : '를');

// 판을 시작할 때 이번에 쓸 글자를 고르고 안내 문장을 만든다
export function prepare(round) {
  if (round.lines) return { ...round, text: ' ' };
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
  const lines = round.lines
    ? round.lines.map(s => ({ c: 0, pts: sample(s) }))
    : chars.flatMap((ch, c) => strokes(ch).map(s => ({ c, pts: sample(s) })));
  const assist = round.assist ?? 0; // 0 = 숫자 쓰기처럼 보조 수준이 없는 게임
  let lost = 0; // 엉뚱한 곳에서 시작해 안내한 시각
  const flipped = []; // 거꾸로(좌우 반전) 쓰기 시작한 숫자 칸
  let si = 0, idx = 0, drawing = false, hinting = false, cell, ox, oy;

  el.innerHTML = '<svg class="ew"></svg>';
  const svg = el.firstElementChild;
  const px = (c, [x, y]) => [ox + c * (cell + 12) + x * cell / 300, oy + y * cell / 300];
  const str = (l, pts) => pts.map(p => px(l.c, p).map(v => v.toFixed(1)).join(',')).join(' ');

  function draw() {
    const l = lines[si], sw = cell * .075;
    // 보조 수준: 1 전부, 2 점선, 3 흐린 점선과 시작점, 4 빈 칸. 힌트를 누르면 1로 보여 준다
    const a = hinting && assist > 1 ? 1 : assist;
    const dot = (p, cls, label = '') => `<g class="${cls}" transform="translate(${p})"><circle r="${sw * .7}"/>${label && `<text dy=".35em">${label}</text>`}</g>`;
    const arrow = () => {
      const p = px(l.c, l.pts[idx]), q = px(l.c, l.pts[Math.min(idx + 5, l.pts.length - 1)]);
      const t = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
      return `<g class="go${hinting || lost ? ' hl' : ''}" transform="translate(${p}) rotate(${t})"><circle r="${sw * .95}"/>${a < 3 ? `<path d="M${-sw * .35} ${-sw * .45} L${sw * .45} 0 L${-sw * .35} ${sw * .45}"/>` : ''}</g>`;
    };
    const demo = () => `<g class="demo"><text dy="1em">👆</text><animateMotion dur="2.4s" repeatCount="indefinite" path="M${l.pts.map(p => px(l.c, p).join(' ')).join(' L')}"/></g>`;
    svg.innerHTML = chars.map((_, c) => {
      const [x, y] = px(c, [0, 0]);
      return `<rect class="cell${l && l.c === c ? ' on' : ''}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="24"/>`;
    }).join('')
      + (a < 4 || !l ? lines.map(q => `<polyline class="road d${a}" stroke-width="${a < 2 ? sw * 1.5 : sw}" points="${str(q, q.pts)}"/>`).join('') : '')
      + lines.slice(0, si).map(q => `<polyline class="ink" stroke-width="${sw}" points="${str(q, q.pts)}"/>`).join('')
      + (l && idx ? `<polyline class="ink" stroke-width="${sw}" points="${str(l, l.pts.slice(0, idx + 1))}"/>` : '')
      + (l && a === 1 ? dot(px(l.c, l.pts.at(-1)), 'end') + lines.slice(si + 1).map((q, k) => dot(px(q.c, q.pts[0]), 'ord', si + k + 2)).join('') : '')
      + (l && (a < 4 || lost) ? arrow() : '')
      + (l && a === 1 && !idx ? demo() : '')
      // 숫자 게임: 다 쓰면 그 수만큼 그림이 하나씩 나타난다
      + (!l && round.pic ? Array.from({ length: +round.text }, (_, i) => `<text class="num" style="animation-delay:${i * .12}s" x="${920 + (i % 5) * 62}" y="${150 + Math.floor(i / 5) * 90}">${round.pic}</text>`).join('') : '');
  }

  const mirror = l => { l.pts = l.pts.map(([x, y]) => [300 - x, y]); };
  // 3이나 7을 뒤집어 쓰는 것은 흔하므로 통과시키고, 다 쓰면 바른 모양으로 다시 보여 준다
  function tryFlip(p) {
    const l = lines[si];
    if (!round.pic || idx || flipped[l.c] !== undefined) return;
    const d = q => { const [x, y] = px(l.c, q); return Math.hypot(p[0] - x, p[1] - y); };
    const [x, y] = l.pts[0];
    if (d(l.pts[0]) > 48 && d([300 - x, y]) <= 48) { flipped[l.c] = true; lines.filter(q => q.c === l.c).forEach(mirror); }
  }

  // 가로는 말풍선 위 윗줄(높이 284), 세로는 넓은 위쪽을 쓴다. 화면을 돌려도 쓰던 곳부터 이어진다.
  function layout() {
    const W = el.offsetWidth, H = el.offsetHeight, n = chars.length, port = H > W;
    cell = Math.min(port ? 560 : 284, (W - 80 - 12 * (n - 1)) / n);
    ox = ((round.pic && !port ? 880 : W) - n * cell - 12 * (n - 1)) / 2;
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
    if (assist === 4) tol *= 1.5; // 길이 안 보이므로 더 봐준다
    // ponytail: 길을 차례로 따라가는 판정이라 문서의 '80% 통과'보다 끝까지 가야 하는 점이 다르다. 실기기에서 어려우면 바꾼다
    const near = q => { const [x, y] = px(l.c, q); return Math.hypot(p[0] - x, p[1] - y) < tol; };
    if (!near(l.pts[idx])) return false;
    while (idx < l.pts.length - 1 && near(l.pts[idx + 1])) idx++;
    if (idx === l.pts.length - 1) {
      drawing = false; // 다음 획은 손을 떼고 새로 시작한다
      si++; idx = 0;
      if (si === lines.length) { lines.filter(q => flipped[q.c]).forEach(mirror); draw(); onAnswer(true); return true; }
      sfx.note(NOTES[(si - 1) % NOTES.length]);
    }
    draw();
    return true;
  }

  svg.onpointerdown = e => {
    if (si === lines.length) return;
    svg.setPointerCapture(e.pointerId);
    drawing = true;
    tryFlip(point(el, e));
    if (follow(e)) { lost = 0; return; }
    drawing = false;
    // 다른 곳에서 시작하면 시작점을 비추며 부드럽게 알려 준다
    if (assist && Date.now() - lost > 4000) { lost = Date.now(); draw(); say(START_HERE); }
  };
  svg.onpointermove = e => { if (drawing) follow(e); };
  svg.onpointerup = svg.onpointercancel = () => { drawing = false; };

  layout();
  const ro = new ResizeObserver(() => (svg.isConnected ? layout() : ro.disconnect()));
  ro.observe(el);
  return { hint: on => { hinting = on; draw(); } };
}
