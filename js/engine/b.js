// 엔진 B · 드래그 놓기: 조각(pieces)을 끌어 그 조각이 필요한 자리(targets)에 놓는다.
// target.need = { 조각 key: 개수 }. 모든 자리의 need가 차면 정답. need가 없는 자리나 필요 없는 조각이면 오답.
// 자리 가장자리에서 60px 안이면 판정하고 자석처럼 붙인다.
// round.layout: sort(오른쪽에 자리 세로줄) basket(큰 바구니 하나) mix(물감 섞는 그릇) syl(자모 칸) puzzle(조각판)
import { shuffle, point, box, gap, shake } from './util.js';
import { sfx } from '../core/sound.js';
import { KID } from './kid.js';
import { PLACE, THING } from './room.js';
import { say, LINES } from '../core/voice.js';

const SNAP = 60;

// 퍼즐은 그림 하나(round.pic)를 cols×rows로 잘라 조각과 자리를 만든다
function cut(round) {
  const { cols, rows } = round, W = 300, w = W / cols, h = W / rows, pieces = [], targets = [];
  for (let i = 0; i < cols * rows; i++) {
    const x = (i % cols) * w, y = Math.floor(i / cols) * h;
    pieces.push({ key: 'p' + i, label: `${i + 1}번 조각`,
      html: `<span class="cut" style="width:${w}px;height:${h}px"><span class="whole" style="left:${-x}px;top:${-y}px">${round.pic}</span></span>` });
    targets.push({ need: { ['p' + i]: 1 }, label: `${i + 1}번 자리`, at: [892 + x, 40 + y, w, h] });
  }
  return { pieces, targets };
}

// 패턴 기차: round.seq(기차 칸 그림) 중 round.hidden 자리를 비우고, round.choices에서 끌어 넣는다
function train(round) {
  const { seq, hidden, choices } = round, W = 1153, w = Math.min(150, W / (seq.length + 1) - 10);
  const x = i => 40 + (W - (seq.length + 1) * (w + 10)) / 2 + (i + 1) * (w + 10);
  const count = c => Math.max(1, hidden.filter(i => seq[i] === c).length); // 같은 그림이 두 칸이면 조각도 두 개
  return {
    pieces: choices.flatMap(c => Array.from({ length: count(c) }, () => ({ key: c, pic: c, label: c }))),
    targets: hidden.map(i => ({ need: { [seq[i]]: 1 }, label: `${i + 1}번째 빈 칸`, at: [x(i), 60, w, 130] })),
    cars: `<span class="car loco" style="left:${x(-1)}px;width:${w}px">🚂</span>` + seq.map((c, i) =>
      `<span class="car" style="left:${x(i)}px;width:${w}px">${hidden.includes(i) ? '❓' : c}</span>`).join(''),
  };
}

// 꼬마 가게 영수증: round.prices = [[물건, 값]...], 합만큼 동전을 낸다
function receipt(round) {
  const sum = round.prices.reduce((a, p) => a + p[1], 0);
  return {
    pieces: Array.from({ length: Math.max(5, sum + 1) }, () => ({ key: 'w', pic: '🪙', label: '동전' })),
    targets: [{ label: '계산대', pic: '🏪', need: { w: sum }, at: [830, 40, 360, 360] }],
  };
}

// 숫자 집: 지붕에 전체 수, 방 하나는 채워져 있고 빈 방에 숫자 카드를 넣는다. round.parts = [채운 수, 빈 방의 수]
function house(round) {
  const [given, n] = round.parts, total = given + n;
  const picks = [...new Set([n, n + 1, n - 1, n + 2, given].filter(v => v > 0 && v <= total))].slice(0, 4);
  return {
    pieces: picks.map(v => ({ key: String(v), pic: String(v), label: String(v) })),
    targets: [{ label: '빈 방', need: { [n]: 1 }, at: [616, 175, 150, 180] }],
  };
}

// 옷 입히기: round.wear = 입어야 하는 것, round.sky = 창밖 날씨. 옷마다 몸에 붙는 자리와 크기
const CLOTHES = { umbrella: ['☂️', '우산', .98, .36, .9], boots: ['🥾', '장화', .5, .93, .7], glasses: ['🕶️', '선글라스', .5, .13, .45],
  scarf: ['🧣', '목도리', .5, .27, .55], tshirt: ['👕', '반팔 옷', .5, .46, .8], coat: ['🧥', '두꺼운 옷', .5, .46, .9] };
function dress(round) {
  return {
    pieces: Object.entries(CLOTHES).map(([key, [pic, label]]) => ({ key, pic, label })),
    targets: [{ label: '아이', art: KID, need: Object.fromEntries(round.wear.map(k => [k, 1])), at: [410, 20, 330, 540] }],
  };
}

// 글자 칸: 완성된 글자를 칸에 크게 그리고, 이어진 덩어리(자음·모음·받침)별로 나누어 조각마다 한 장씩 만든다.
// 조각을 놓으면 그 덩어리가 나타나므로 제시어 글자와 똑같은 모양이 된다. 나누기가 안 되면 네모 구역(at)으로 가린다.
const ROLE = {
  right: (x, y) => (x < .56 ? 'c' : 'v'), below: (x, y) => (y < .5 ? 'c' : 'v'),
  rightF: (x, y) => (y > .62 ? 'f' : x < .56 ? 'c' : 'v'), belowF: (x, y) => (y < .42 ? 'c' : y < .72 ? 'v' : 'f'),
};
function sylParts(host, t, size) {
  const R = 2, S = Math.round(size * R), cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d', { willReadFrequently: true }), cs = getComputedStyle(host);
  ctx.font = `800 ${S * .76}px ${cs.fontFamily}`;
  ctx.fillStyle = cs.getPropertyValue('--ink').trim() || '#4A2E12';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(t.ch, S / 2, S / 2 + S * .04);
  const px = ctx.getImageData(0, 0, S, S).data, lab = new Int32Array(S * S), comps = [];
  for (let i = 0; i < S * S; i++) {
    if (lab[i] || px[i * 4 + 3] < 40) continue;
    const id = comps.length + 1, stack = [i], c = { id, n: 0, sx: 0, sy: 0 };
    lab[i] = id;
    while (stack.length) {
      const q = stack.pop(), x = q % S, y = (q - x) / S;
      c.n++; c.sx += x; c.sy += y;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue;
        const n = ny * S + nx;
        if (!lab[n] && px[n * 4 + 3] >= 40) { lab[n] = id; stack.push(n); }
      }
    }
    if (c.n > S * S * .0008) comps.push({ ...c, role: ROLE[t.kind](c.sx / c.n / S, c.sy / c.n / S) }); // 점 같은 잡티는 버린다
  }
  const out = t.slots.map(s => {
    const mine = comps.filter(c => c.role === s.role);
    if (!mine.length) return null;
    const layer = document.createElement('canvas');
    layer.width = layer.height = S;
    const lc = layer.getContext('2d'), img = lc.createImageData(S, S), ids = new Set(mine.map(c => c.id));
    for (let i = 0; i < S * S; i++) if (ids.has(lab[i])) for (let k = 0; k < 4; k++) img.data[i * 4 + k] = px[i * 4 + k];
    lc.putImageData(img, 0, 0);
    layer.className = 'part';
    return layer;
  });
  return out.every(Boolean) ? out : null;
}

// 소리로 읽는 것: 낱말
export const lines = r => r.words?.map(([w]) => w) ?? [];

const look = p => p.html ?? (p.color ? `<span class="paint" style="--c:${p.color}"></span><b>${p.label}</b>` : p.pic);

export function mount(el, round, onAnswer) {
  const layout = round.layout;
  const src = layout === 'puzzle' ? cut(round) : layout === 'train' ? train(round) : layout === 'dress' ? dress(round) : layout === 'receipt' ? receipt(round) : layout === 'house' ? house(round) : round;
  const room = layout === 'sort'; // 제자리 정리: 그림으로 그린 자리·물건은 이모지 대신 쓴다
  const pieces = shuffle(room ? src.pieces.map(p => THING[p.label] ? { ...p, html: THING[p.label] } : p) : src.pieces);
  const targets = room ? shuffle(src.targets.map(t => PLACE[t.word] ? { ...t, pic: undefined, art: PLACE[t.word] } : t)) : src.targets;
  const at = t => t.at ?? null;
  const extra = {
    dress: () => `<div class="sky" aria-label="창밖 날씨"><span>${round.sky}</span></div>`,
    receipt: () => `<div class="bill" aria-label="영수증">${round.prices.map(([p, n]) => `<p>${p} ${'●'.repeat(n)}</p>`).join('')}<p class="sum">= ${'●'.repeat(round.prices.reduce((a, p) => a + p[1], 0))}</p></div><span class="guest">🐰</span>`,
    house: () => `<div class="roof">${round.parts[0] + round.parts[1]}</div><div class="room">${round.parts[0]}</div>`,
    train: () => `<div class="cars" aria-label="패턴 기차">${src.cars}</div>`,
    basket: () => round.order
      ? `<div class="order" aria-label="주문">${round.order.map(o => `<span>${o}</span>`).join('')}</div>` : '',
    mix: () => `<div class="goal" aria-label="만들 색 ${round.goal.label}"><span class="paint" style="--c:${round.goal.color}"></span><b>${round.goal.label}</b></div>`,
    syl: () => `<div class="goal${round.two ? ' two' : ''}" aria-label="만들 글자 ${round.goal}"><span>${round.goal}</span><b>${round.word}</b></div>`,
    puzzle: () => `<div class="ghost" aria-hidden="true"><span class="whole">${round.pic}</span></div>`,
  }[layout]?.() ?? '';

  el.innerHTML = `<div class="eb ${layout}${round.two ? ' two' : ''}${round.long ? ' long' : ''}">${extra}
    <div class="tgs">${targets.map((t, i) => {
      const a = at(t);
      return `<div class="tg" data-i="${i}" aria-label="${t.label ?? ''}"${a ? ` style="position:absolute;left:${a[0]}px;top:${a[1]}px;width:${a[2]}px;height:${a[3]}px"` : ''}>${
        t.ch ? `<span class="sylg" style="font-size:${a[2] * .76}px">${t.slots.map((s, n) => `<i class="part" data-n="${n}" style="clip-path:inset(${s.at.map(v => v + '%').join(' ')})">${t.ch}</i>`).join('')}</span>` : ''}${t.art ?? ''}${t.pic ? `<span class="pic">${t.pic}</span>` : ''}${t.word ? `<b>${t.word}</b>` : ''}${round.count ? '<b class="cnt"></b>' : ''}</div>`;
    }).join('')}</div>
    <div class="pcs"${src.pool ? ` style="left:${src.pool[0]}px;top:${src.pool[1]}px;width:${src.pool[2]}px;height:${src.pool[3]}px"` : ''}>${pieces.map((p, i) => `<div class="pc" data-i="${i}" aria-label="${p.label ?? ''}">${look(p)}</div>`).join('')}</div></div>`;

  const pcs = [...el.querySelectorAll('.pc')], tgs = [...el.querySelectorAll('.tg')];
  if (layout === 'syl') targets.forEach((t, i) => {
    const host = tgs[i].querySelector('.sylg'), layers = host && sylParts(host, t, t.at[2]);
    if (layers) { host.innerHTML = ''; layers.forEach((c, n) => { c.dataset.n = n; host.append(c); }); } // 못 나누면 네모 구역으로 가린다
  });
  const total = t => Object.values(t.need ?? {}).reduce((a, b) => a + b, 0);
  const got = targets.map(() => ({}));
  const landed = targets.map(() => 0), mixed = [];
  const wants = (i, key) => (targets[i].need?.[key] ?? 0) > (got[i][key] ?? 0);
  const isFull = i => total(targets[i]) > 0 && landed[i] === total(targets[i]);
  const showCount = () => round.count && (el.querySelector('.cnt').textContent = `${landed[0]} / ${total(targets[0])}`);
  showCount();

  const nearest = c => {
    let best = null, d = SNAP;
    tgs.forEach((t, i) => {
      const g = gap(c, box(el, t));
      if (g < d || (best === null && g <= d)) { d = g; best = i; }
    });
    return best !== null && isFull(best) ? null : best; // 이미 찬 자리에 놓으면 오답이 아니라 그냥 제자리로
  };
  const mark = i => tgs.forEach((t, j) => t.classList.toggle('near', j === i));

  // 놓인 조각의 가운데 자리: 하나만 받는 자리는 가운데(sort는 이름을 안 가리게 오른쪽), 여럿이면 3칸씩 쌓는다
  function spot(i, key) {
    const b = box(el, tgs[i]), n = total(targets[i]), k = landed[i];
    if (layout === 'sort') return [b.x + b.w * .74, b.cy];
    if (n === 1 || layout === 'mix') return [b.cx, b.cy];
    return [b.x + b.w * (k % 3 + 1) / 4, b.y + b.h * .3 + Math.floor(k / 3) * 80];
  }

  el.onpointerdown = e => {
    const p = e.target.closest('.pc:not(.done)');
    if (!p) return;
    p.setPointerCapture(e.pointerId);
    const now = box(el, p); // 제자리로 돌아가는 중에 다시 잡으면 지금 보이는 자리부터 끈다
    p.classList.add('drag');
    p.style.transform = '';
    const home = box(el, p), [sx, sy] = point(el, e), piece = pieces[p.dataset.i];
    let c;
    const move = ([x, y]) => {
      c = [now.cx + x - sx, now.cy + y - sy];
      p.style.transform = `translate(${c[0] - home.cx}px, ${c[1] - home.cy}px)`;
    };
    move([sx, sy]);
    p.onpointermove = ev => { move(point(el, ev)); mark(nearest(c)); };
    p.onpointerup = p.onpointercancel = () => {
      p.onpointermove = p.onpointerup = p.onpointercancel = null;
      p.classList.remove('drag');
      mark(null);
      const i = nearest(c);
      if (i === null || !wants(i, piece.key)) {
        p.style.transform = '';
        if (i !== null) { shake(tgs[i]); onAnswer(false); }
        return;
      }
      const worn = layout === 'dress' && CLOTHES[piece.key], tb = box(el, tgs[i]);
      if (layout === 'dress') tgs[i].querySelector(`.wear[data-k="${piece.key}"]`).classList.add('on'); // 아이가 그 옷을 입은(쓴·든) 모습이 나타난다
      if (layout === 'syl') { // 조각은 사라지고, 완성된 글자 속 그 조각 구역이 나타난다
        const n = targets[i].slots.map((s, m) => [s, m]).filter(([s]) => s.key === piece.key)[got[i][piece.key] ?? 0][1];
        tgs[i].querySelector(`.part[data-n="${n}"]`).classList.add('on');
      }
      const [tx, ty, fit] = worn ? [tb.x + tb.w * worn[2], tb.y + tb.h * worn[3]] : spot(i, piece.key);
      const scale = fit ? fit : worn ? worn[4] : layout === 'sort' || total(targets[i]) > 1 ? .62 : 0;
      p.style.transform = layout === 'syl' || layout === 'dress' ? '' : `translate(${tx - home.cx}px, ${ty - home.cy}px)${scale ? ` scale(${[].concat(scale)})` : ''}`;
      p.classList.add('done');
      got[i][piece.key] = (got[i][piece.key] ?? 0) + 1;
      landed[i]++;
      showCount();
      if (layout === 'mix') { // 놓을 때마다 지금까지 놓은 물감이 섞인 색이 되고, 다 놓으면 만들려던 색
        (mixed[i] ??= []).push(piece.color);
        const rgb = mixed[i].map(c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16))), avg = [0, 1, 2].map(k => Math.round(rgb.reduce((a, c) => a + c[k], 0) / rgb.length));
        tgs[i].style.setProperty('--c', isFull(i) ? round.goal.color : `rgb(${avg})`);
      }
      if (targets.every((t, j) => !total(t) || isFull(j))) { el.firstElementChild.classList.add('end'); onAnswer(true); return; }
      sfx.note('E');
      if (round.count) say(LINES.count[landed[i] - 1]);
    };
  };

  return {
    // 힌트 문장은 데이터 순서대로 말하므로, 아직 필요한 조각 중 데이터 순서가 가장 앞인 것을 비춘다
    hint: on => {
      const p = pcs.filter(x => !x.classList.contains('done') && targets.some((_, i) => wants(i, pieces[x.dataset.i].key)))
        .sort((x, y) => src.pieces.indexOf(pieces[x.dataset.i]) - src.pieces.indexOf(pieces[y.dataset.i]))[0];
      pcs.forEach(x => x.classList.toggle('hl', on && x === p));
      tgs.forEach((t, i) => t.classList.toggle('hl', on && !!p && wants(i, pieces[p.dataset.i].key)));
    },
  };
}
