// 엔진 A의 장면형 · 찾아 누르기. 다 찾으면 정답, 다른 곳을 누르면 오답.
// 다른 그림(22): round = { scene: [[그림, x%, y%, 크기px]...], diffs: [{ i, to? }] }  오른쪽 그림의 i번째를 to로 바꾸거나 없앤다
// 숨은 동물(23): round = { find: [동물...], hide: [[그림, x, y]...] } (게임 영역 좌표). find에 없는 동물은 방해꾼
import { point, shake } from './util.js';
import { sfx } from '../core/sound.js';
import { say } from '../core/voice.js';

const HELLO = '안녕!';
export const lines = r => (r.find ? [HELLO] : []);

const at = (x, y, size, inner, cls = '') => `<span class="obj ${cls}" style="left:${x};top:${y};font-size:${size}px">${inner}</span>`;
const PANEL = { w: 580, h: 530, x: [24, 628], y: 24 };

export function mount(el, round, onAnswer) {
  // 찾을 곳: { spots: [[x, y], ...] (누르면 되는 가운데들), r }
  const marks = round.diffs
    ? round.diffs.map(({ i }) => {
      const [, px, py, size] = round.scene[i];
      return { spots: PANEL.x.map(x => [x + px * PANEL.w / 100, PANEL.y + py * PANEL.h / 100]), r: Math.max(64, size * .65) };
    })
    : round.hide.map(([pic, x, y]) => ({ pic, spots: [[x, y + 30]], r: 80, goal: round.find.includes(pic) }));
  const goals = marks.filter(m => m.goal ?? true);

  if (round.diffs) {
    el.innerHTML = `<div class="ef">${PANEL.x.map((x, side) => `<div class="panel" style="left:${x}px">${round.scene.map(([pic, px, py, size], i) => {
      const d = side && round.diffs.find(d => d.i === i);
      return d && !d.to ? '' : at(px + '%', py + '%', size, d ? d.to : pic);
    }).join('')}</div>`).join('')}</div>`;
  } else {
    el.innerHTML = `<div class="ef forest"><div class="want">${round.find.map(p => `<span data-p="${p}"><i>${p}</i></span>`).join('')}</div>
      ${round.hide.map(([pic, x, y], i) => at(x + 'px', y + 'px', 80, pic, 'pet p' + i) + at(x - 10 + 'px', y + 70 + 'px', 130, '🌳')).join('')}</div>`;
  }
  const root = el.firstElementChild;
  const ring = ([x, y], r, cls) => root.insertAdjacentHTML('beforeend', `<i class="ring ${cls}" style="left:${x - r}px;top:${y - r}px;width:${r * 2}px;height:${r * 2}px"></i>`);
  let left = goals.length;

  el.onpointerdown = e => {
    const p = point(el, e);
    const near = m => m.spots.some(([x, y]) => Math.hypot(p[0] - x, p[1] - y) <= m.r);
    const m = marks.find(m => !m.done && near(m));
    if (!left || marks.some(q => q.done && near(q))) return; // 이미 찾은 곳은 그냥 둔다
    if (!m || m.goal === false) {
      if (m) shake(root.querySelector('.p' + marks.indexOf(m)));
      onAnswer(false);
      return;
    }
    m.done = true;
    root.querySelectorAll('.hl').forEach(n => n.remove());
    if (m.pic) {
      root.querySelector('.p' + marks.indexOf(m)).classList.add('out');
      root.querySelector(`[data-p="${m.pic}"]`).classList.add('got');
    } else m.spots.forEach(s => ring(s, m.r, 'found'));
    if (--left === 0) { onAnswer(true); return; }
    sfx.note('E');
    if (m.pic) say(HELLO);
  };
  return {
    hint: on => {
      root.querySelectorAll('.hl').forEach(n => n.remove());
      const m = goals.find(m => !m.done);
      if (on && m) m.spots.forEach(s => ring(s, m.r, 'hl'));
    },
  };
}
