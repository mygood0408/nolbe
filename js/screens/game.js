// 게임 공통 화면 (C안): 진행 점, 게임 영역, 토끼 + 말풍선 + 다시 듣기 + 힌트
import { createGame } from '../core/game.js';
import { finishGame, md } from '../core/progress.js';
import { say } from '../core/voice.js';
import { sfx } from '../core/sound.js';
import { get } from '../core/store.js';
import { go, allowPortrait } from '../main.js';
import * as test from '../engine/test.js';
import * as A from '../engine/a.js';
import * as B from '../engine/b.js';
import * as C from '../engine/c.js';
import * as D from '../engine/d.js';
import * as F from '../engine/f.js';

const ENGINES = { test, A, B, C, D, F };
const HINT_MS = 4000;
const PRAISE = ['잘했어!', '최고야!', '맞았어!', '멋져!'];
const RETRY = ['괜찮아, 다시 해볼까?', '천천히 다시 찾아보자.'];
const pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));

// 게임 데이터가 아직 없으면(1단계) 테스트 게임으로 연다. 기록은 누른 게임 id로 남는다.
async function load(id) {
  try {
    const r = await fetch(`games/${id}.json`);
    if (r.ok) return r.json();
  } catch { /* 오프라인이고 캐시에 없음 */ }
  return (await fetch('games/game-test.json')).json();
}

export default async function game(root, meta) {
  const def = await load(meta.id);
  const g = createGame(def);
  const engine = ENGINES[def.engine];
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

  const tell = p => { $('.msg').textContent = p.say; return say(p); };

  function clearHint() {
    clearTimeout(hintTimer);
    view?.hint(false);
    $('.tag').hidden = true;
  }

  function show() {
    scr.querySelectorAll('.prog i').forEach((d, i) => d.classList.toggle('on', i < g.index));
    view = engine.mount($('.play'), g.current, onAnswer);
    tell(g.current.prompt);
  }

  async function onAnswer(ok) {
    if (busy) return;
    const res = g.answer(ok);
    if (res.type === 'wrong') { sfx.wrong(); tell({ say: pick(RETRY) }); return; }
    busy = true;
    clearHint();
    sfx.correct();
    // TTS가 끝 신호를 안 주는 기기가 있어 최대 3초만 기다린다
    await Promise.race([tell({ say: (name ? `${name}, ` : '') + pick(PRAISE) }), wait(3000)]);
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
      say(r.bookDone ? '스티커북을 다 채웠어! 선물 쿠폰이 생겼어!' : '참 잘했어요! 도장 쾅!');
    } else {
      ov.innerHTML = `<div class="card"><div class="char">🐰</div><p>끝까지 잘했어요!<br>다음엔 도장을 받아 보자!</p>
        <div class="row2"><button class="big" data-go="again">🔁 다시 하기</button><button class="big" data-go="home">🏠 처음으로</button></div></div>`;
      say('끝까지 잘했어! 다음엔 도장을 받아 보자!');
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
  $('.replay').onclick = () => tell(g.current.prompt);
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
