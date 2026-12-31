// 38번 달려라 토끼 (B · 가고 싶은 줄을 터치). round = { mode: 'candy' | 'dodge', sec, goal? }
// 가로 화면은 가로줄(사탕이 오른쪽에서), 세로 화면은 세로줄(위에서). 실패는 없다: 놓치거나 부딪혀도 그대로 달린다.
import { sfx } from '../core/sound.js';
import { get } from '../core/store.js';

const CROSS = { slow: 5, normal: 4, fast: 3.2 }; // 끝에서 토끼까지 오는 데 걸리는 초 (settings.speed)
const GAP = 1.8; // 다음 것이 나오는 간격(초)
const AT = .14; // 토끼 위치 (진행 방향 끝에서의 비율)

export function mount(el, round, onAnswer) {
  el.innerHTML = `<div class="er"><div class="lane"></div><div class="lane"></div><div class="lane"></div><b class="got">🍬 0</b><i class="me"><span>🐇</span></i><button class="go">▶ 게임 시작</button></div>`;
  const root = el.firstElementChild, me = root.querySelector('.me'), score = root.querySelector('.got');
  const cross = CROSS[get('settings.speed', 'slow')] ?? CROSS.slow;
  let lane = 1, items = [], last = null, clock = 0, next = 0, got = 0, hit = 0, total = 0, started = false, moved = 0;
  const reacts = [];

  const place = (n, l, p) => { n.style.setProperty('--l', l); n.style.setProperty('--p', p); };
  place(me, lane, AT);

  root.onpointerdown = e => {
    const r = root.getBoundingClientRect(), port = !!el.closest('.port');
    const k = port ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
    const to = Math.max(0, Math.min(2, Math.floor(k * 3)));
    if (to === lane) return;
    lane = to;
    place(me, lane, AT);
    moved = performance.now();
  };

  function spawn() {
    const rock = round.mode === 'dodge' && total % 2 === 1;
    const l = Math.floor(Math.random() * 3);
    const node = document.createElement('i');
    node.className = 'obj';
    node.textContent = rock ? '🪨' : '🍬';
    root.append(node);
    place(node, l, 1.05);
    items.push({ node, l, p: 1.05, rock, born: performance.now() });
    total++;
  }

  function frame(now) {
    if (!root.isConnected) return;
    const dt = Math.min(.05, (now - (last ?? now)) / 1000); // 화면이 꺼졌다 돌아와도 건너뛰지 않는다
    last = now;
    clock += dt;
    if (clock >= next && clock < round.sec - cross) { spawn(); next = clock + GAP; }
    items = items.filter(o => {
      o.p -= dt * (1 - AT) / cross;
      place(o.node, o.l, o.p);
      // 충돌은 보이는 크기보다 좁게
      if (o.l === lane && Math.abs(o.p - AT) < .05) {
        o.node.remove();
        if (o.rock) { hit++; sfx.wrong(); me.animate([{ rotate: '-20deg' }, { rotate: '20deg' }, { rotate: '0deg' }], 400); return false; }
        got++;
        score.textContent = `🍬 ${got}`;
        sfx.candy();
        if (moved > o.born) reacts.push(moved - o.born); // 나온 뒤에 옮겨서 받은 것만
        return false;
      }
      if (o.p < -.1) { o.node.remove(); return false; }
      return true;
    });
    if (clock < round.sec) return requestAnimationFrame(frame);
    const rocks = round.mode === 'dodge' ? Math.floor(total / 2) : 0;
    round.score = rocks ? (rocks - hit) / rocks : total ? got / total : 0;
    if (reacts.length) round.react = Math.round(reacts.reduce((a, v) => a + v, 0) / reacts.length);
    onAnswer(true);
  }

  root.querySelector('.go').onclick = e => { e.stopPropagation(); e.target.remove(); if (!started) { started = true; root.classList.add('on'); requestAnimationFrame(frame); } };
  root.onpointerdown = (old => e => { if (started) old(e); })(root.onpointerdown);

  return {
    hint: on => items.forEach(o => o.node.classList.toggle('hl', on && !o.rock)),
  };
}
