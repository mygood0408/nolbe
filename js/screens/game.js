// 게임 공통 화면 (C안): 진행 점, 게임 영역, 토끼 + 말풍선 + 다시 듣기 + 힌트
import { createGame } from '../core/game.js';
import { finishGame, md } from '../core/progress.js';
import { say, LINES } from '../core/voice.js';
import { sfx } from '../core/sound.js';
import { get } from '../core/store.js';
import { go, allowPortrait } from '../main.js';
import * as A from '../engine/a.js';
import * as B from '../engine/b.js';
import * as C from '../engine/c.js';
import * as D from '../engine/d.js';
import * as F from '../engine/f.js';
import * as write from '../engine/write.js';
import * as xylo from '../engine/xylo.js';
import * as dice from '../engine/dice.js';
import * as memory from '../engine/memory.js';
import * as candy from '../engine/candy.js';
import * as fingers from '../engine/fingers.js';

const ENGINES = { A, B, C, D, F, write, xylo, dice, memory, candy, fingers };
const HINT_MS = 4000;
const pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));

export default async function game(root, meta) {
  const def = await fetch(`games/${meta.id}.json`).then(r => r.json()).catch(() => null);
  if (!def) return go('home'); // 오프라인인데 저장된 파일도 없을 때
  const engine = ENGINES[def.engine];
  if (def.themes) def.rounds = def.themes[get(`game.${meta.id}.plays`, 0) % def.themes.length];
  if (engine.prepare) def.rounds = def.rounds.map(engine.prepare); // 판마다 달라지는 문제(한글 따라 쓰기)
  const g = createGame(def);
  const name = get('app.childName', '');
  allowPortrait(!!def.orientation?.includes('portrait'));

  root.innerHTML = `<div class="scr game">
  <div class="hd"><button class="back" aria-label="처음으로">←</button>
    <div class="prog">${def.rounds.map(() => '<i></i>').join('')}</div><span class="sub">${meta.title}</span></div>
  <div class="stage"><div class="play"></div><span class="tag" hidden>💡 힌트</span></div>
  <div class="guide"><div class="char">🐰</div><div class="bubble"><span class="msg"></span>
    <div class="btns"><button class="replay">🔊 다시 듣기</button><button class="hint">💡 힌트</button></div></div></div>
  </div>`;
  const scr = root.firstElementChild;
  const $ = s => scr.querySelector(s);
  let busy = false;
  let view;
  let hintTimer;
  let turn = 0;

  const tell = p => { $('.msg').textContent = p.say; return say(p); };

  // 안내를 읽고, 읽은 뒤 시작할 것이 있는 엔진(실로폰)은 이어서 시작한다
  async function ask(intro) {
    const t = ++turn;
    if (intro) {
      $('.msg').textContent = g.current.prompt.say;
      await say(intro);
      if (t !== turn || !scr.isConnected) return;
    }
    await tell(g.current.prompt);
    if (t === turn && scr.isConnected) view.start?.();
  }

  function clearHint() {
    clearTimeout(hintTimer);
    view?.hint(false);
    $('.tag').hidden = true;
  }

  function show() {
    scr.querySelectorAll('.prog i').forEach((d, i) => d.classList.toggle('on', i < g.index));
    view = engine.mount($('.play'), g.current, onAnswer);
    ask(g.index === 0 && meta.title);
  }

  async function onAnswer(ok) {
    if (busy) return;
    turn++;
    const { praise } = g.current;
    const res = g.answer(ok);
    if (res.type === 'wrong') { sfx.wrong(); tell({ say: pick(LINES.retry) }); return; }
    busy = true;
    clearHint();
    sfx.correct();
    // 칭찬을 끝까지 읽되, 완성된 그림을 볼 시간은 1.4초 이상 준다
    const word = pick(LINES.praise);
    await Promise.all([wait(1400), tell(praise ?? { say: (name ? `${name}, ` : '') + word, voice: word })]);
    if (!scr.isConnected) return;
    busy = false;
    if (res.type === 'next') show(); else done(res.result);
  }

  function done(result) {
    scr.querySelectorAll('.prog i').forEach(d => d.classList.add('on'));
    const r = finishGame(meta.id, result, def.passScore);
    const ov = document.createElement('div');
    ov.className = 'ov';
    if (r.passed) {
      ov.innerHTML = `<div class="card"><div class="bigstamp"><span>참</span><span>잘했어요</span></div>
        <div class="sdate">${md(r.stamps.at(-1))}</div>
        <p>${r.bookDone ? '스티커북을 다 채웠어요!<br>선물 쿠폰이 생겼어요 🎁' : `도장 ${r.stamps.length}개 모았어요!`}</p>
        <div class="row2"><button class="big" data-go="book">📖 스티커북</button><button class="big" data-go="home">🏠 처음으로</button></div></div>`;
      sfx.stamp();
      say(r.bookDone ? LINES.bookDone : LINES.stamp);
    } else {
      ov.innerHTML = `<div class="card"><div class="char">🐰</div><p>끝까지 잘했어요!<br>다음엔 도장을 받아 보자!</p>
        <div class="row2"><button class="big" data-go="again">🔁 다시 하기</button><button class="big" data-go="home">🏠 처음으로</button></div></div>`;
      say(LINES.again);
    }
    ov.onclick = e => {
      const t = e.target.closest('[data-go]')?.dataset.go;
      if (t === 'again') go('game', meta);
      else if (t === 'book') go('book', r.bookDone ? { book: r.book, stamps: r.stamps } : undefined);
      else if (t) go('home');
    };
    scr.append(ov);
  }

  $('.back').onclick = () => { clearHint(); go('home'); };
  $('.replay').onclick = () => { if (!busy) ask(); };
  $('.hint').onclick = () => {
    if (busy) return;
    clearHint();
    view.hint(true);
    $('.tag').hidden = false;
    tell(g.current.hint ?? g.current.prompt);
    hintTimer = setTimeout(clearHint, HINT_MS);
  };

  show();
}
