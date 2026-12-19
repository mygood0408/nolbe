// 엔진 B · 드래그 놓기: 조각(pieces)을 끌어 그 조각이 필요한 자리(targets)에 놓는다.
// target.need = { 조각 key: 개수 }. 모든 자리의 need가 차면 정답. need가 없는 자리나 필요 없는 조각이면 오답.
// 자리 가장자리에서 60px 안이면 판정하고 자석처럼 붙인다.
// round.layout: sort(오른쪽에 자리 세로줄) basket(큰 바구니 하나) mix(물감 섞는 그릇) table(책상 위·아래·옆) syl(자모 칸) puzzle(조각판)
import { shuffle, point, box, gap, shake } from './util.js';
import { sfx } from '../core/sound.js';
import { say } from '../core/voice.js';

const SNAP = 60;
const COUNT = ['하나!', '둘!', '셋!', '넷!', '다섯!'];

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

// 자모 칸: 모음이 오른쪽에 붙는 글자와 아래에 붙는 글자
const SYL = {
  right: [[884, 72, 130, 220], [1034, 72, 130, 220]],
  below: [[924, 46, 200, 130], [924, 188, 200, 130]],
};

const look = p => p.html ?? (p.color ? `<span class="paint" style="--c:${p.color}"></span><b>${p.label}</b>` : p.pic);

export function mount(el, round, onAnswer) {
  const layout = round.layout;
  const src = layout === 'puzzle' ? cut(round) : layout === 'train' ? train(round) : round;
  const pieces = shuffle(src.pieces);
  const targets = layout === 'sort' ? shuffle(src.targets) : src.targets;
  const at = (t, i) => t.at ?? (layout === 'syl' ? SYL[round.vowel][i] : null);
  const extra = {
    train: () => `<div class="cars" aria-label="패턴 기차">${src.cars}</div>`,
    basket: () => round.order
      ? `<div class="order" aria-label="주문">${round.order.map(o => `<span>${o}</span>`).join('')}</div>` : '',
    mix: () => `<div class="goal" aria-label="만들 색 ${round.goal.label}"><span class="paint" style="--c:${round.goal.color}"></span><b>${round.goal.label}</b></div>`,
    table: () => '<div class="desk" aria-hidden="true"></div>',
    syl: () => `<div class="goal" aria-label="만들 글자 ${round.goal}"><span>${round.goal}</span><b>${round.word}</b></div><div class="made" aria-hidden="true">${round.goal}</div>`,
    puzzle: () => `<div class="ghost" aria-hidden="true"><span class="whole">${round.pic}</span></div>`,
  }[layout]?.() ?? '';

  el.innerHTML = `<div class="eb ${layout}">${extra}
    <div class="tgs">${targets.map((t, i) => {
      const a = at(t, i);
      return `<div class="tg" data-i="${i}" aria-label="${t.label ?? ''}"${a ? ` style="position:absolute;left:${a[0]}px;top:${a[1]}px;width:${a[2]}px;height:${a[3]}px"` : ''}>${
        t.pic ? `<span class="pic">${t.pic}</span>` : ''}${t.word ? `<b>${t.word}</b>` : ''}${round.count ? '<b class="cnt"></b>' : ''}</div>`;
    }).join('')}</div>
    <div class="pcs">${pieces.map((p, i) => `<div class="pc" data-i="${i}" aria-label="${p.label ?? ''}">${look(p)}</div>`).join('')}</div></div>`;

  const pcs = [...el.querySelectorAll('.pc')], tgs = [...el.querySelectorAll('.tg')];
  const total = t => Object.values(t.need ?? {}).reduce((a, b) => a + b, 0);
  const got = targets.map(() => ({}));
  const landed = targets.map(() => 0);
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
  function spot(i) {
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
      const [tx, ty] = spot(i);
      p.style.transform = `translate(${tx - home.cx}px, ${ty - home.cy}px)${layout === 'sort' || total(targets[i]) > 1 ? ' scale(.62)' : ''}`;
      p.classList.add('done');
      got[i][piece.key] = (got[i][piece.key] ?? 0) + 1;
      landed[i]++;
      showCount();
      if (layout === 'mix') tgs[i].style.setProperty('--c', isFull(i) ? round.goal.color : piece.color);
      if (targets.every((t, j) => !total(t) || isFull(j))) { el.firstElementChild.classList.add('end'); onAnswer(true); return; }
      sfx.note('E');
      if (round.count) say(COUNT[landed[i] - 1]);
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
