// 엔진 D(획) · 한글 따라 쓰기: 회색 길을 획순대로 손가락으로 따라간다. 손을 떼도 이어서 쓸 수 있고 오답은 없다.
// round = { step, pick: [글자나 낱말...] } 또는 { step, name: true, pick: [이름이 없을 때 쓸 낱말] }
import { point, pickOne, split } from './util.js';
import { strokes, NAME } from './jamo.js';
import { sfx } from '../core/sound.js';
import { get } from '../core/store.js';
import { say } from '../core/voice.js';
import { START_HERE } from '../core/hangul.js';

const STEP = 8; // 300칸 기준 점 간격
const REACH = 10; // 한 번에 앞으로 갈 수 있는 점 수
const ROAD = .13, INK = .06; // 길 굵기, 잉크 굵기 (칸 크기 비율). 잉크는 길보다 가늘어 길 안에 들어간다
export const PASS = .85; // 손가락이 길 안에 있던 비율이 이 이상이어야 '잘 쓴' 것 (한글 따라 쓰기 성공 기준)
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
  return { prompt: { say: `${read}${eul(read)} 따라 써 볼까?` }, hint: { say: '번호 동그라미에서 시작해서 점선 화살표를 따라가 봐.' }, praise: { say: `${read}! 잘 썼어!` } };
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
  // 한글 따라 쓰기(round.hide): 처음엔 쓰는 순서를 숨기고, 힌트를 누를 때마다 글자 하나씩 순서(번호·점선 화살표)를 보여 준다
  const hide = !!round.hide;
  let shown = hide ? 0 : chars.length;
  const vis = q => q.c < shown;
  // 손가락이 실제로 지나간 자리 (칸 기준 300 단위). 길 가장자리 안으로만 그려지고, 길 안에 있던 비율을 센다
  const ink = [];
  let inN = 0, totN = 0, orderBad = false;

  el.innerHTML = '<svg class="ew"></svg>';
  const svg = el.firstElementChild;
  const px = (c, [x, y]) => [ox + c * (cell + 12) + x * cell / 300, oy + y * cell / 300];
  const str = (l, pts) => pts.map(p => px(l.c, p).map(v => v.toFixed(1)).join(',')).join(' ');

  function draw() {
    const l = lines[si], sw = cell * .075, shownNow = l && vis(l);
    // 보조 수준: 1 전부, 2 점선, 3 흐린 점선과 시작점, 4 빈 칸. 힌트를 누르면 1로 보여 준다
    const a = (hide ? hide && shownNow : hinting) && assist > 1 ? 1 : assist;
    const no = q => lines.filter(x => x.c === q.c).indexOf(q) + 1; // 글자마다 1번, 2번…
    const dot = (p, cls, label = '') => `<g class="${cls}" transform="translate(${p})"><circle r="${sw * .75}"/>${label && `<text dy=".35em">${label}</text>`}</g>`;
    // 쓸 방향: 남은 길을 따라 흐르는 점선과 끝의 화살촉 (손가락 그림 대신)
    const flow = () => {
      const rest = l.pts.slice(idx), [p, q] = [px(l.c, rest.at(-2) ?? rest[0]), px(l.c, rest.at(-1))];
      const t = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, h = sw * 1.1;
      return `<polyline class="flow" stroke-width="${sw * .4}" points="${str(l, rest)}"/><path class="head" transform="translate(${q}) rotate(${t})" d="M${-h} ${-h * .8} L${h * .5} 0 L${-h} ${h * .8} Z"/>`;
    };
    const [px0, py0, pw, ph] = [ox - 26, oy - 26, chars.length * cell + (chars.length - 1) * 12 + 52, cell + 52];
    svg.innerHTML = `<defs><pattern id="gp" width="${cell / 6}" height="${cell / 6}" patternUnits="userSpaceOnUse"><path d="M${cell / 6} 0H0V${cell / 6}" fill="none" stroke="#EADFCB" stroke-width="2"/></pattern></defs>`
      + `<rect class="paper" x="${px0}" y="${py0}" width="${pw}" height="${ph}" rx="30" fill="url(#gp)"/>`
      + chars.map((_, c) => {
        const [x, y] = px(c, [0, 0]);
        return `<rect class="cell${l && l.c === c ? ' on' : ''}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="24"/>`
          + `<line class="gl" x1="${x + cell / 2}" y1="${y + 8}" x2="${x + cell / 2}" y2="${y + cell - 8}"/><line class="gl" x1="${x + 8}" y1="${y + cell / 2}" x2="${x + cell - 8}" y2="${y + cell / 2}"/>`;
      }).join('')
      + (a < 4 || !l ? (a < 2 ? lines.map(q => `<polyline class="edge" stroke-width="${cell * ROAD + 5}" points="${str(q, q.pts)}"/>`).join('') : '') + lines.map(q => `<polyline class="road d${a}" stroke-width="${cell * ROAD}" points="${str(q, q.pts)}"/>`).join('') : '')
      + lines.map((q, i) => q.snap ? `<polyline class="ink" stroke-width="${cell * INK}" points="${str(q, q.pts)}"/>`
        : (ink[i] ?? []).map(seg => `<polyline class="ink" stroke-width="${cell * INK}" points="${str(q, seg.length > 1 ? seg : [...seg, ...seg])}"/>`).join('')).join('')
      + (l && a < 4 && shownNow ? flow() : '')
      // 쓰는 순서: 아직 안 쓴 획마다 시작점에 번호 (지금 획은 손가락 자리에서 번호가 따라간다)
      + (l && a < 4 ? lines.slice(si + 1).filter(vis).map(q => dot(px(q.c, q.pts[0]), 'ord', no(q))).join('') : '')
      + (l && ((a < 4 && shownNow) || lost) ? `<g class="go${hinting || lost ? ' hl' : ''}" transform="translate(${px(l.c, l.pts[idx])})"><circle r="${sw * .95}"/>${shownNow ? `<text dy=".35em">${no(l)}</text>` : ''}</g>` : '')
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

  function follow(e, down) {
    const l = lines[si], p = point(el, e);
    const closed = Math.hypot(l.pts[0][0] - l.pts.at(-1)[0], l.pts[0][1] - l.pts.at(-1)[1]) < 1;
    // 손가락 굵기만큼 봐준다. 동그라미는 한 번 누른 것만으로 다 채워지지 않게 크기에 맞춰 줄인다
    const size = Math.max(...l.pts.map(q => q[1])) - Math.min(...l.pts.map(q => q[1]));
    let tol = Math.max(22, Math.min(34, cell * .11));
    if (closed) tol = Math.min(tol, size * cell / 300 * .55);
    if (assist === 4) tol *= 1.5; // 길이 안 보이므로 더 봐준다
    // 잉크는 손가락과 가장 가까운 길 위의 점까지만 간다: 선 밖으로 나가지 않고, 손가락보다 앞서 가지도 않는다.
    // 한 번에 REACH점(약 80칸)까지만 앞으로 가므로 살짝 눌러서 한꺼번에 완성되지 않는다.
    let best = -1, bd = tol;
    for (let j = idx; j <= Math.min(idx + REACH, l.pts.length - 1); j++) {
      const [x, y] = px(l.c, l.pts[j]), d = Math.hypot(p[0] - x, p[1] - y);
      if (d < bd) { bd = d; best = j; }
    }
    if (best >= 0 || !down) totN++; // 새로 누르는 곳이 길이 아닌 것은 쓰는 중이 아니므로 세지 않는다
    // 잉크: 손가락이 지나간 자리를 그대로 그린다(길 밖으로 벗어나도 그려진다). 길 안에 있던 비율은 따로 센다
    const half = cell * ROAD / 2, at = p;
    if (best >= 0 && bd <= half * (assist === 4 ? 1.8 : 1)) inN++;
    if (best < 0 && (down || !ink[si])) return false; // 길이 아닌 곳에서 새로 시작한 것은 그리지 않는다
    (ink[si] ??= []);
    if (down) ink[si].push([]);
    if (!ink[si].length) ink[si].push([]);
    ink[si].at(-1).push([(at[0] - ox - l.c * (cell + 12)) * 300 / cell, (at[1] - oy) * 300 / cell]);
    if (best < 0) { draw(); return false; } // 길을 벗어나면 그 자리만 그려지고 글자는 앞으로 가지 않는다
    idx = best;
    if (idx === l.pts.length - 1) {
      drawing = false; // 다음 획은 손을 떼고 새로 시작한다
      si++; idx = 0;
      if (si === lines.length) {
        lines.filter(q => flipped[q.c]).forEach(q => { mirror(q); q.snap = true; });
        round.quality = { order: !orderBad, ratio: totN ? inN / totN : 1 }; // 한글 따라 쓰기 성공 판정 (game.js)
        draw(); onAnswer(true); return true;
      }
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
    if (follow(e, true)) { lost = 0; return; }
    drawing = false;
    // 지금 쓸 획이 아닌 다른 획의 길에서 시작하면 순서가 틀린 것
    const p = point(el, e), tol = Math.max(22, Math.min(34, cell * .11));
    if (lines.slice(si + 1).some(q => q.pts.some(t => Math.hypot(p[0] - px(q.c, t)[0], p[1] - px(q.c, t)[1]) < tol))) orderBad = true;
    // 다른 곳에서 시작하면 시작점을 비추며 부드럽게 알려 준다
    if (assist && Date.now() - lost > 4000) { lost = Date.now(); draw(); say(START_HERE); }
  };
  svg.onpointermove = e => { if (drawing) follow(e); };
  svg.onpointerup = svg.onpointercancel = () => { drawing = false; };

  layout();
  const ro = new ResizeObserver(() => (svg.isConnected ? layout() : ro.disconnect()));
  ro.observe(el);
  // 힌트: 한글 따라 쓰기는 누를 때마다 글자 하나씩 순서를 계속 보여 준다 (끄지 않는다). 숫자 쓰기는 잠깐 길을 또렷하게
  return { hint: (on, step = 1) => { if (hide) { if (on) shown = Math.min(chars.length, Math.max(shown, step)); } else hinting = on; draw(); } };
}
