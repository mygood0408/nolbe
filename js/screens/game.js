// 게임 공통 화면 (C안): 진행 점, 게임 영역, 토끼 + 말풍선 + 다시 듣기 + 힌트
import { createGame } from '../core/game.js';
import { finishGame, md } from '../core/progress.js';
import { say, LINES } from '../core/voice.js';
import { sfx } from '../core/sound.js';
import { get, set } from '../core/store.js';
import * as ability from '../core/ability.js';
import { learnWritten } from '../core/learn.js';
import { go, allowPortrait } from '../main.js';
import * as A from '../engine/a.js';
import * as B from '../engine/b.js';
import * as C from '../engine/c.js';
import * as D from '../engine/d.js';
import * as F from '../engine/f.js';
import * as write from '../engine/write.js';
import * as maze from '../engine/maze.js';
import * as xylo from '../engine/xylo.js';
import * as dice from '../engine/dice.js';
import * as memory from '../engine/memory.js';
import * as candy from '../engine/candy.js';
import * as fingers from '../engine/fingers.js';
import * as find from '../engine/find.js';
import * as run from '../engine/run.js';
import * as order from '../engine/order.js';
import { paint } from '../core/scenes.js';
import { face } from '../core/store.js';
import { pickLearned } from '../core/learn.js';
import * as hangul from '../core/hangul.js';
import * as firstsound from '../core/firstsound.js';
import * as makeletter from '../core/makeletter.js';
import * as pairs from '../core/pairs.js';

const ENGINES = { A, B, C, D, F, write, maze, xylo, dice, memory, candy, fingers, find, run, order };
const HINT_MS = 4000;
const IDLE_MS = 10000, IDLE_TIMES = 2; // 입력이 없으면 다시 읽어 준다. 자리를 비운 태블릿이 계속 떠들지 않게 문제마다 두 번까지
const pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));

// 한글 따라 쓰기의 역 고르기. 지금 배우는 역에 기차가 서 있고, 아무 역이나 갈 수 있다
function stations(root, meta) {
  allowPortrait(false);
  root.innerHTML = `<div class="scr game"><div class="hd"><button class="back" aria-label="처음으로">←</button><span class="sub">${meta.title}</span></div>
    <div class="stage"><div class="stations">${hangul.STAGES.map(([pic, name], i) =>
      `<button data-s="${i + 1}"${hangul.stage() === i + 1 ? ' class="now"' : ''}><b>${pic}</b>${name}</button>`).join('')}</div></div>
    <div class="guide"><div class="char">${face()}</div><div class="bubble"><span class="msg">${hangul.PICK_SAY}</span><div class="btns"><button class="replay">🔊 다시 듣기</button></div></div></div></div>`;
  const scr = root.firstElementChild;
  scr.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.s) go('game', { ...meta, stage: +b.dataset.s });
    else if (b.classList.contains('back')) go('home');
    else say({ say: hangul.PICK_SAY });
  };
  say({ say: hangul.PICK_SAY });
}

// 문제가 더 많은 게임: 다시 하면 지난번에 낸 문제는 빼고 다른 문제를 낸다. 다 돌고 나면 처음부터 다시 섞는다.
// 순서는 원래 순서를 지킨다(쉬운 것 → 어려운 것). last 표시가 있는 문제("마지막이야!")는 한 판에 하나만, 맨 끝에 놓는다.
// grp가 같은 문제(손님 주문 → 계산)는 한 쌍으로 함께 뽑는다.
function fresh(id, pool, play) {
  const mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
  let seen = get(`game.${id}.seen`, []);
  const units = [];
  pool.forEach(r => { const u = r.grp && units.find(x => x.grp === r.grp); if (u) u.rs.push(r); else units.push({ grp: r.grp, rs: [r] }); });
  const key = u => JSON.stringify(u.rs), lasts = units.filter(u => u.rs.some(r => r.last)), norm = units.filter(u => !lasts.includes(u));
  const take = (list, k) => {
    let un = list.filter(u => !seen.includes(key(u)));
    if (un.length < k) { // 한 바퀴 다 돌았다: 이 목록의 기록을 지우고 새로 시작
      seen = seen.filter(s => !list.some(u => key(u) === s));
      un = [...un, ...mix(list.filter(u => !un.includes(u))).slice(0, k - un.length)];
    }
    const out = mix(un).slice(0, k);
    seen = [...seen, ...out.map(key)];
    return out;
  };
  const k = Math.round(play / norm[0].rs.length);
  const picked = [...take(norm, lasts.length ? k - 1 : k).sort((x, y) => units.indexOf(x) - units.indexOf(y)), ...(lasts.length ? take(lasts, 1) : [])];
  set(`game.${id}.seen`, seen);
  return picked.flatMap(u => u.rs);
}

export default async function game(root, meta) {
  const def = await fetch(`games/${meta.id}.json`).then(r => r.json()).catch(() => null);
  if (!def) return go('home'); // 오프라인인데 저장된 파일도 없을 때
  const engine = ENGINES[def.engine];
  if (def.stages) {
    if (!meta.stage) return stations(root, meta);
    def.rounds = hangul.rounds(meta.stage);
  }
  if (def.themes) def.rounds = def.themes[get(`game.${meta.id}.plays`, 0) % def.themes.length];
  if (def.learnedFirst) def.rounds = pickLearned(def.rounds, def.learnedFirst);
  let lv = 1;
  const nLv = def.levels?.length ?? def.cards?.length ?? 0;
  if (nLv) lv = ability.level(meta.id.slice(5), nLv);
  if (def.levels) def.rounds = def.levels[lv - 1];
  if (def.cards) def.rounds = { firstsound, makeletter, pairs }[def.builder].build(def, lv);
  if (def.play && def.rounds.length > def.play) def.rounds = fresh(meta.id, def.rounds, def.play);
  if (engine.prepare) def.rounds = def.rounds.map(engine.prepare); // 판마다 달라지는 문제(한글 따라 쓰기)
  if (def.engine === 'write' && !def.stages) def.rounds = def.rounds.map(r => ({ ...r, item: `n${r.text}`, assist: hangul.assistOf(`n${r.text}`) }));
  const g = createGame(def);
  const name = get('app.childName', '');
  allowPortrait(!!def.orientation?.includes('portrait'));

  root.innerHTML = `<div class="scr game${def.fold ? ' fold' : ''}">
  <div class="hd"><button class="back" aria-label="처음으로">←</button>
    <div class="prog">${def.rounds.map(() => '<i></i>').join('')}</div><span class="sub">${meta.title}</span></div>
  <div class="stage"><div class="play"></div><span class="tag" hidden>💡 힌트</span></div>
  <div class="guide"><div class="char">${face()}</div><div class="bubble"><span class="msg"></span>
    <div class="btns"><button class="replay">🔊 다시 듣기</button><button class="hint">💡 힌트</button></div></div></div>
  </div>`;
  const scr = root.firstElementChild;
  paint(scr.querySelector('.stage'), meta.id.slice(5));
  const $ = s => scr.querySelector(s);
  let busy = false;
  let view;
  let hintTimer;
  let turn = 0;
  let idleTimer, idles = 0;
  const began = Date.now();
  let hints = 0; // 이 문제에서 힌트가 나온 횟수 (1번째, 2번째 힌트가 다르게 나온다)
  let helped = false; // 이 문제에서 힌트 버튼을 눌렀는지
  const note = (result, completed) => ability.record({ ...(def.engine === 'write' && { level: def.rounds[0].assist, levelMax: 4 }), ...(nLv && { level: lv, levelMax: nLv }), gameId: meta.id.slice(5), score: completed ? ability.score(meta.id.slice(5), def.rounds, result) : null, miss: result.wrong, ms: Date.now() - began, completed, ...(def.rounds[0].react && { react: def.rounds[0].react }) });

  const tell = p => { $('.msg').textContent = p.say; return say(p); };

  // 안내를 읽고, 읽은 뒤 시작할 것이 있는 엔진(실로폰)은 이어서 시작한다
  let silentDone = false;
  async function ask(intro) {
    const t = ++turn;
    if (def.silentStart && !silentDone) { silentDone = true; $('.msg').textContent = g.current.prompt.say; return; } // 처음엔 아무 말 없이 시작 버튼만 (38번)
    if (intro) {
      $('.msg').textContent = g.current.prompt.say;
      await say(intro);
      if (t !== turn || !scr.isConnected) return;
    }
    await tell(g.current.prompt);
    if (t !== turn || !scr.isConnected) return;
    view.start?.();
    wake();
  }

  // 10초 동안 만지지 않으면 정답 후보를 비추고 지시문을 다시 읽는다
  function wake() {
    clearTimeout(idleTimer);
    if (def.noIdle || idles >= IDLE_TIMES || g.index === def.rounds.length) return;
    idleTimer = setTimeout(() => {
      if (!scr.isConnected || busy || document.hidden) return;
      idles++;
      if (!def.persistHint) showHint(); // 한글 따라 쓰기는 힌트를 아이가 직접 누를 때만 (성공 기준에 힌트가 들어 있다)
      ask();
    }, IDLE_MS);
  }

  // n번째 힌트 문장: hint, hints[0], hints[1]… 순서. 문장이 다 떨어지면 마지막 안내
  function hintLine() {
    const c = g.current, list = [c.hint, ...(c.hints ?? [])].filter(Boolean), n = hints || 1;
    return list[n - 1] ?? (c.lead != null ? { say: LINES.lastHint } : list.at(-1) ?? c.prompt);
  }

  function showHint() {
    clearHint();
    g.hinted();
    view.hint(true, ++hints);
    $('.tag').hidden = false;
    if (!def.persistHint) hintTimer = setTimeout(clearHint, HINT_MS); // persistHint: 힌트(쓰기 순서)는 이 문제가 끝날 때까지 계속 보인다
  }

  function clearHint() {
    clearTimeout(hintTimer);
    if (!def.persistHint || busy) view?.hint(false);
    $('.tag').hidden = true;
  }

  function show() {
    scr.querySelectorAll('.prog i').forEach((d, i) => d.classList.toggle('on', i < g.index));
    idles = 0;
    hints = 0;
    scr.classList.toggle('fold', !!(def.fold || g.current.fold));
    view = engine.mount($('.play'), g.current, onAnswer);
    ask(g.current.intro);
  }

  async function onAnswer(ok) {
    if (busy) return;
    turn++;
    const cur = g.current, { praise, text } = cur;
    const res = g.answer(ok);
    if (res.type === 'wrong') {
      sfx.wrong();
      // 같은 문제를 두 번 틀리면 힌트
      if (res.misses >= (def.hintAfter ?? 2)) { showHint(); if (!def.silentHint) tell(hintLine()); }
      else tell(g.current.wrong ?? { say: pick(LINES.retry) });
      wake();
      return;
    }
    busy = true;
    clearTimeout(idleTimer);
    if (def.engine === 'write') learnWritten(text);
    // 한글 따라 쓰기 '성공': 힌트 없이, 쓰기 순서가 맞고, 길 안에 85% 이상 (숫자 쓰기는 힌트만 본다)
    if (def.engine === 'write') hangul.report(meta.stage ?? 0, cur, helped || (def.stages && !(cur.quality?.order && cur.quality.ratio >= write.PASS)));
    helped = false;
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
    note(result, true);
    if (nLv && result.wrong === 0) ability.win(meta.id.slice(5), lv, nLv); // 오답 없는 판 = 승급 성공 1번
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
    ov.insertAdjacentHTML('afterbegin', Array.from({ length: 24 }, (_, i) =>
      `<i class="pop" style="left:${(i * 41) % 100}%;animation-delay:${(i % 8) * .12}s">${['🎉', '✨', '🎊', '⭐'][i % 4]}</i>`).join(''));
    scr.append(ov);
  }

  $('.back').onclick = () => {
    const done = g.index === def.rounds.length;
    if (!done && (g.index || g.result.wrong)) note(g.result, false); // 하다가 나간 판
    clearHint(); clearTimeout(idleTimer); go('home');
  };
  // 만지는 동안에는 기다린다
  scr.onpointerdown = scr.onpointermove = scr.onpointerup = () => { if (!busy) wake(); };
  $('.replay').onclick = () => { if (!busy) ask(); };
  $('.hint').onclick = () => {
    if (busy) return;
    helped = true;
    showHint();
    if (!def.silentHint && (!def.persistHint || hints === 1)) tell(hintLine());
    wake();
  };

  show();
}
