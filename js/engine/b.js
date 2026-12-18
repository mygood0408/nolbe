// 엔진 B · 드래그 놓기: 조각(pieces)을 끌어 key가 같은 자리(targets)에 놓는다.
// 자리 가장자리에서 60px 안이면 판정하고 자석처럼 가운데로 붙인다. 다 놓으면 정답.
import { shuffle, point, box, gap, shake } from './util.js';
import { sfx } from '../core/sound.js';

const SNAP = 60;
const fish = c => `<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M8 40 L32 16 L36 40 L32 64 Z" fill="${c}"/>
  <ellipse cx="72" cy="40" rx="42" ry="28" fill="${c}"/><circle cx="96" cy="32" r="6" fill="#fff"/><circle cx="97" cy="32" r="3" fill="#212121"/></svg>`;
const look = it => it.color ? fish(it.color) : it.pic;

export function mount(el, round, onAnswer) {
  const pieces = shuffle(round.pieces), targets = shuffle(round.targets);
  el.innerHTML = `<div class="eb">
    <div class="pcs">${pieces.map((p, i) => `<div class="pc" data-i="${i}" aria-label="${p.label ?? ''}">${look(p)}</div>`).join('')}</div>
    <div class="tgs">${targets.map((t, i) =>
      `<div class="tg" data-i="${i}" aria-label="${t.label ?? ''}" style="--c:${t.color ?? '#D6EBFF'}">${t.pic ?? ''}</div>`).join('')}</div></div>`;
  const pcs = [...el.querySelectorAll('.pc')], tgs = [...el.querySelectorAll('.tg')];
  let left = pieces.length;

  const nearest = c => {
    let best = null, d = SNAP;
    tgs.forEach((t, i) => {
      if (t.classList.contains('full')) return;
      const g = gap(c, box(el, t));
      if (g <= d) { d = g; best = i; }
    });
    return best;
  };
  const mark = i => tgs.forEach((t, j) => t.classList.toggle('near', j === i));

  el.onpointerdown = e => {
    const p = e.target.closest('.pc:not(.done)');
    if (!p) return;
    p.setPointerCapture(e.pointerId);
    const home = box(el, p), [sx, sy] = point(el, e);
    let c = [home.cx, home.cy];
    p.classList.add('drag');
    p.onpointermove = ev => {
      const [x, y] = point(el, ev);
      p.style.transform = `translate(${x - sx}px, ${y - sy}px)`;
      c = [home.cx + x - sx, home.cy + y - sy];
      mark(nearest(c));
    };
    p.onpointerup = p.onpointercancel = () => {
      p.onpointermove = p.onpointerup = p.onpointercancel = null;
      p.classList.remove('drag');
      mark(null);
      const i = nearest(c);
      if (i === null) { p.style.transform = ''; return; }
      if (targets[i].key !== pieces[p.dataset.i].key) {
        p.style.transform = '';
        shake(tgs[i]);
        onAnswer(false);
        return;
      }
      const t = box(el, tgs[i]);
      p.style.transform = `translate(${t.cx - home.cx}px, ${t.cy - home.cy}px)`;
      p.classList.add('done');
      tgs[i].classList.add('full');
      if (--left === 0) onAnswer(true); else sfx.note('E');
    };
  };

  return {
    hint: on => {
      // 힌트 문장은 데이터 순서 첫 조각을 말하므로 그 순서로 고른다
      const p = pcs.filter(x => !x.classList.contains('done'))
        .sort((x, y) => round.pieces.indexOf(pieces[x.dataset.i]) - round.pieces.indexOf(pieces[y.dataset.i]))[0];
      const key = p && pieces[p.dataset.i].key;
      pcs.forEach(x => x.classList.toggle('hl', on && x === p));
      tgs.forEach((t, i) => t.classList.toggle('hl', on && targets[i].key === key && !t.classList.contains('full')));
    },
  };
}
