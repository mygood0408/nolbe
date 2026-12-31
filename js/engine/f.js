// 엔진 F · 선 잇기: 위쪽 줄(left)과 오른쪽 줄(right)에서 key가 같은 짝을 선으로 잇는다.
// 끌어서 잇거나, 하나를 누르고 짝을 눌러도 된다. 짝 가장자리에서 60px 안이면 판정.
import { shuffle, point, box, gap, shake } from './util.js';
import { sfx } from '../core/sound.js';
import { say } from '../core/voice.js';

const SNAP = 60;

export function mount(el, round, onAnswer) {
  const L = shuffle(round.left), Rt = shuffle(round.right);
  const W = el.offsetWidth, H = el.offsetHeight;
  const card = (it, side, i) => `<button class="pr" data-s="${side}" data-i="${i}" aria-label="${it.label ?? ''}">${it.pic}</button>`;
  const ch = Math.min(150, (H - 110) / L.length - 14); // 글자·그림 카드는 같은 크기, 장수가 늘면 줄어든다
  el.innerHTML = `<div class="ef${round.words ? ' words' : ''}"${round.words ? ` style="--ch:${ch}px"` : ''}><svg viewBox="0 0 ${W} ${H}"><g class="lines"></g><line class="band" visibility="hidden"/></svg>
    <div class="lt">${L.map((it, i) => card(it, 'l', i)).join('')}</div>
    <div class="rt">${Rt.map((it, i) => card(it, 'r', i)).join('')}</div></div>`;
  const cards = [...el.querySelectorAll('.pr')];
  const item = c => (c.dataset.s === 'l' ? L : Rt)[c.dataset.i];
  // 선 끝: 위쪽 줄은 카드 아래 가운데, 오른쪽 줄은 카드 왼쪽 가운데
  const anchor = c => { const b = box(el, c); return c.dataset.s === 'l' ? (round.columns ? [b.x + b.w, b.cy] : [b.cx, b.y + b.h]) : [b.x, b.cy]; };
  const bandEl = el.querySelector('.band');
  const setLine = (l, [x1, y1], [x2, y2]) => Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => l.setAttribute(k, v));
  let sel = null, left = L.length;

  const pick = c => { sel = c; cards.forEach(x => x.classList.toggle('sel', x === c)); if (c && round.words) say(item(c).label); }; // 글자를 못 읽으니 눌러 보면 읽어 준다
  const nearOther = p => {
    let best = null, d = SNAP;
    cards.forEach(c => {
      if (c.dataset.s === sel.dataset.s || c.classList.contains('done')) return;
      const g = gap(p, box(el, c));
      if (g <= d) { d = g; best = c; }
    });
    return best;
  };

  function judge(a, b) {
    pick(null);
    if (item(a).key !== item(b).key) { shake(b); onAnswer(false); return; }
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    setLine(l, anchor(a), anchor(b));
    el.querySelector('.lines').append(l);
    a.classList.add('done');
    b.classList.add('done');
    if (--left === 0) onAnswer(true); else sfx.note('E');
  }

  el.onpointerdown = e => {
    const c = e.target.closest('.pr:not(.done)');
    if (!c) return;
    if (sel && sel.dataset.s !== c.dataset.s) { judge(sel, c); return; }
    pick(c);
    c.setPointerCapture(e.pointerId);
    let over = null;
    c.onpointermove = ev => {
      const p = point(el, ev);
      setLine(bandEl, anchor(c), p);
      bandEl.setAttribute('visibility', 'visible');
      over = nearOther(p);
      cards.forEach(x => x.classList.toggle('near', x === over));
    };
    c.onpointerup = c.onpointercancel = ev => {
      c.onpointermove = c.onpointerup = c.onpointercancel = null;
      bandEl.setAttribute('visibility', 'hidden');
      cards.forEach(x => x.classList.remove('near'));
      if (over) judge(c, over);
      else if (gap(point(el, ev), box(el, c)) > 0) pick(null); // 아무 데도 아닌 곳에 놓으면 취소, 제자리에서 떼면 선택 유지
    };
  };

  return {
    hint: on => {
      // 힌트 문장은 데이터 순서 첫 짝을 말하므로, 아직 안 이은 것 중 데이터 순서가 가장 앞인 짝을 비춘다
      const lc = cards.filter(c => c.dataset.s === 'l' && !c.classList.contains('done'));
      const a = lc.sort((x, y) => round.left.indexOf(item(x)) - round.left.indexOf(item(y)))[0];
      const b = a && cards.find(c => c.dataset.s === 'r' && item(c).key === item(a).key);
      cards.forEach(c => c.classList.toggle('hl', on && (c === a || c === b)));
    },
  };
}
