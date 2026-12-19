// 35번 사탕 나눠 담기 (A · 둥근 접시).
// round.mode: split(사탕 total개를 두 접시에 나눠 담기) | merge(두 접시를 모으면 몇 개) | lid(한 접시를 뚜껑으로 가리고 맞히기)
// merge·lid는 parts = [왼쪽, 오른쪽]. 나눈 방법은 math.bonds.{total}에 모은다(뒤집은 것은 같은 방법).
import { point, box, gap, shake, shuffle } from './util.js';
import { sfx } from '../core/sound.js';
import { say } from '../core/voice.js';
import { get, set } from '../core/store.js';

const NOTES = ['C', 'D', 'E', 'G', 'A'];
const WORD = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const candy = '<i class="candy">🍬</i>';
const WARN = '이쪽 접시에도 사탕을 넣어 줄까?';
const praise = (a, b, again) => `${WORD[a]}, ${WORD[b]}. 모두 ${WORD[a + b]}!${again ? ' 다음엔 다른 방법도 찾아보자!' : ''}`;
// 녹음할 문장 (tools/lines.mjs)
export const lines = r => r.mode !== 'split' ? [praise(...r.parts)]
  : [WARN, ...Array.from({ length: r.total - 1 }, (_, i) => [praise(i + 1, r.total - i - 1), praise(i + 1, r.total - i - 1, true)]).flat()];

export function mount(el, round, onAnswer) {
  const split = round.mode === 'split';
  const total = split ? round.total : round.parts[0] + round.parts[1];
  const answer = round.mode === 'merge' ? total : round.parts?.[1];
  // 보기: 정답과 가까운 수 2개
  const picks = split ? [] : shuffle([answer, ...[answer + 1, answer - 1, answer + 2].filter(n => n > 0).slice(0, 2)]);

  el.innerHTML = `<div class="ek">
    <div class="total"><b>${round.mode === 'merge' ? '?' : total}</b></div>
    ${split ? `<div class="pile">${candy.repeat(total)}</div>` : ''}
    ${[0, 1].map(i => `<div class="plate p${i}">${
      split ? '' : round.mode === 'lid' && i ? '<span class="lid">❓</span>' : candy.repeat(round.parts[i])}<b class="cnt"></b></div>`).join('')}
    <div class="nums">${picks.map(n => `<button data-n="${n}">${n}</button>`).join('')}</div></div>`;
  const root = el.firstElementChild;
  const plates = [...root.querySelectorAll('.plate')];
  const got = [0, 0];

  function finish() {
    const [a, b] = split ? got : round.parts;
    let again = false;
    if (split) {
      const key = `math.bonds.${total}`, pair = [a, b].sort((x, y) => x - y).join('+');
      const seen = get(key, []);
      if (seen.includes(pair)) again = true;
      else set(key, [...seen, pair]);
    }
    round.praise = { say: praise(a, b, again) };
    onAnswer(true);
  }

  if (!split) {
    root.onclick = e => {
      const b = e.target.closest('button');
      if (!b || root.classList.contains('end')) return;
      if (+b.dataset.n !== answer) {
        shake(b);
        // 하나씩 짚어 가며 세는 시범
        root.querySelectorAll('.candy').forEach((c, i) => c.animate(
          [{ scale: 1 }, { scale: 1.5 }, { scale: 1 }], { duration: 400, delay: i * 400 }));
        onAnswer(false);
        return;
      }
      root.classList.add('end');
      const lid = root.querySelector('.lid');
      if (lid) lid.outerHTML = candy.repeat(answer); // 뚜껑을 열어 확인
      finish();
    };
  } else {
    root.onpointerdown = e => {
      const c = e.target.closest('.pile .candy');
      if (!c) return;
      c.setPointerCapture(e.pointerId);
      const from = box(el, c), [sx, sy] = point(el, e);
      let at = [from.cx, from.cy];
      const over = () => plates.findIndex(p => gap(at, box(el, p)) <= 60);
      c.onpointermove = ev => {
        const [x, y] = point(el, ev);
        at = [from.cx + x - sx, from.cy + y - sy];
        c.style.translate = `${x - sx}px ${y - sy}px`;
        plates.forEach((p, i) => p.classList.toggle('near', i === over()));
      };
      c.onpointerup = c.onpointercancel = () => {
        c.onpointermove = c.onpointerup = c.onpointercancel = null;
        plates.forEach(p => p.classList.remove('near'));
        const i = over();
        c.style.translate = '';
        if (i < 0) return;
        const last = got[0] + got[1] === total - 1;
        if (last && !got[1 - i]) { shake(plates[1 - i]); say(WARN); return; }
        plates[i].prepend(c);
        got[i]++;
        plates[i].querySelector('.cnt').textContent = got[i];
        if (last) { root.classList.add('end'); finish(); return; }
        sfx.note(NOTES[(got[0] + got[1] - 1) % NOTES.length]);
      };
    };
  }

  return {
    hint: on => {
      root.querySelectorAll('.nums button').forEach(b => b.classList.toggle('hl', on && +b.dataset.n === answer));
      if (split) plates.forEach((p, i) => p.classList.toggle('hl', on && !got[i]));
    },
  };
}
