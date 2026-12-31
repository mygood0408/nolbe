// 핵심 로직 자체 점검: node tests/core.test.mjs
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = {
  getItem: k => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
};

const { get, set, today } = await import('../js/core/store.js');
const P = await import('../js/core/progress.js');
const { createGame } = await import('../js/core/game.js');

// 1. 한 판: 첫 시도 정답만 firstTry로 센다
const g = createGame({ rounds: [{}, {}, {}] });
assert.equal(g.answer(true).type, 'next');
assert.equal(g.answer(false).type, 'wrong');
assert.equal(g.answer(true).type, 'next');
const end = g.answer(true);
assert.deepEqual(end, { type: 'done', result: { firstTry: 2, clean: 2, correct: 3, wrong: 1 } });

// 2. passScore 미만이면 도장 없음, 이상이면 도장 1개 + 기록
assert.equal(P.finishGame('game-08', end.result, 3).passed, false);
const ok = P.finishGame('game-08', end.result, 2);
assert.equal(ok.passed, true);
assert.equal(ok.stamps.length, 1);
assert.equal(get('game.08', undefined), undefined); // 접두어 없는 키는 없다
assert.equal(get('game.game-08.plays'), 2);
assert.equal(get('game.game-08.wrong'), 2);
assert.equal(P.hasPlayed('game-08'), true);
assert.ok(mem.has('nolbe.app.stamps'));

// 3. 20칸이 차면 쿠폰 1장 + 다음 권, 날짜는 도장마다 저장
for (let i = 0; i < 18; i++) P.addStamp('2026-12-01');
const full = P.addStamp('2026-12-18');
assert.equal(full.bookDone, true);
assert.equal(full.stamps.length, 20);
assert.equal(full.stamps[19], '2026-12-18');
assert.deepEqual(get('app.coupons'), [{ book: 1, date: '2026-12-18' }]);
assert.equal(get('app.book'), 2);
assert.deepEqual(get('app.stamps'), []);

// 4. 비밀번호 없이 제한을 켤 수 없다
assert.throws(() => P.setLimit('plays', 2));

// 5. 판 수 제한 → 잠금 → 틀린 비밀번호는 실패, 맞으면 그날 리셋
await P.setPin('1234');
assert.notEqual(get('app.parentPin'), '1234'); // 평문 저장 안 함
set('app.today', { date: today(), seconds: 0, plays: 0 });
P.setLimit('plays', 2);
assert.equal(P.isLocked(), false);
P.finishGame('game-10', { firstTry: 0, correct: 1, wrong: 0 }, 1);
P.finishGame('game-10', { firstTry: 0, correct: 1, wrong: 0 }, 1);
assert.equal(P.isLocked(), true);
assert.equal(await P.unlock('0000'), false);
assert.equal(P.isLocked(), true);
assert.equal(await P.unlock('1234'), true);
assert.equal(P.isLocked(), false);

// 6. 시간 제한
P.setLimit('minutes', 1);
P.addSeconds(59);
assert.equal(P.isLocked(), false);
P.addSeconds(1);
assert.equal(P.isLocked(), true);

// 7. 날짜가 바뀌면 사용량 자동 0
set('app.today', { date: '2000-01-01', seconds: 9999, plays: 99 });
assert.equal(P.isLocked(), false);
assert.equal(P.usage().plays, 0);

// 8. 저장값이 깨져 있어도 기본값으로
localStorage.setItem('nolbe.app.book', '{broken');
assert.equal(get('app.book', 1), 1);

// 10. 힌트를 본 문제는 clean에서만 빠진다 (도장 기준은 그대로)
const h = createGame({ rounds: [{}, {}] });
h.hinted();
h.answer(true);
assert.deepEqual(h.answer(true).result, { firstTry: 2, clean: 1, correct: 2, wrong: 0 });

// 11. 능력치 기록: 게임별 점수, 최근 20판만
const A = await import('../js/core/ability.js');
assert.equal(A.score('11', [{}, {}], { clean: 1, wrong: 3 }), .5);
assert.equal(A.score('31', [{ dots: [1, 2, 3] }], { clean: 0, wrong: 1 }), .75);
assert.equal(A.score('21', [{ score: .5 }], { clean: 1, wrong: 0 }), .5);
assert.equal(A.score('28', [{}], { clean: 1, wrong: 0 }), null);
for (let i = 0; i < 25; i++) A.record({ gameId: '11', score: i, miss: 0, completed: true });
assert.equal(get('game.game-11.recent').length, 20);
assert.equal(get('game.game-11.recent')[0].score, 5);

// 12. 따라 쓴 글자 모으기: 종류별로, 겹치지 않게, 숫자는 제외
const L = await import('../js/core/learn.js');
['ㄱ', 'ㄱ', '가', '나비', '3'].forEach(L.learnWritten);
assert.deepEqual([L.learned('jamo'), L.learned('syllables'), L.learned('words')], [['ㄱ'], ['가'], ['나비']]);

// 13. 번호 옮김: 옛 기록이 새 번호로 한 번만 간다
const { renumber } = await import('../js/core/store.js');
const keys = () => [...mem.keys()];
globalThis.localStorage.removeItem = k => mem.delete(k);
const real = Object.keys;
Object.keys = o => (o === globalThis.localStorage ? keys() : real(o));
set('game.game-18.plays', 3);
renumber();
assert.deepEqual([get('game.game-40.plays'), get('game.game-18.plays', 0)], [3, 0]);
set('game.game-18.plays', 1); // 새 18번 게임의 기록은 건드리지 않는다
renumber();
assert.equal(get('game.game-18.plays'), 1);
Object.keys = real;

// 14. 한글 단계: 순서대로 3개, 3번 성공하면 위로, 힌트 2번이면 아래로, 다 하면 다음 역
const H = await import('../js/core/hangul.js');
const first = H.rounds(1);
assert.deepEqual(first.map(r => r.item), ['아', '야', '어']); // 모음은 교과서 순서
assert.ok(first.every(r => r.hide)); // 처음엔 쓰는 순서를 숨긴다
assert.deepEqual(H.rounds(1).map(r => r.item), ['여', '오', '요']); // 다시 하면 지난번과 다른 것
set('hangul.last.1', []);
for (let i = 0; i < 3; i++) H.report(1, { item: '아', assist: 1 }, false);
assert.equal(get('hangul.assist.아'), 2);
H.report(1, { item: '아', assist: 2 }, true);
H.report(1, { item: '아', assist: 2 }, true);
assert.equal(get('hangul.assist.아'), 1);
assert.equal(H.rounds(1)[0].intro, H.AGAIN);
// 잘 쓴 글자(clean) 10번이면 다음 단계. 3번 했으니 7번 더
assert.equal(H.progress(1), 3);
for (let i = 0; i < 6; i++) H.report(1, { item: '이', assist: 3 }, false);
assert.equal(get('hangul.stage'), 1);
H.report(1, { item: '이', assist: 3 }, false);
assert.equal(get('hangul.stage'), 2);
assert.equal(H.ITEMS[3].length, 140);
assert.equal(H.ITEMS[3][1], '나');

// 9. 도장 날짜 표시
assert.equal(P.md('2026-12-08'), '12/8');
assert.equal(P.md('2026-01-18', true), '1월 18일');

console.log('core: all checks passed');

// 배운 자음의 문제가 먼저 뽑힌다
set('hangul.learned.jamo', ['ㅎ']);
assert.ok(L.pickLearned([...'ㄱㄴㄷㅎ'].map(jamo => ({ jamo })), 2).some(r => r.jamo === 'ㅎ'));
console.log('core: learned-first passed');

// 난이도 단계: 오답 없는 판 10번(하루 2번까지만 인정)이면 다음 단계, 내려가지 않고, 맨 위에서는 멈춘다
assert.equal(A.level('13', 3), 1);
for (let i = 0; i < 6; i++) A.win('13', 1, 3, '2026-12-01'); // 같은 날 6번 → 2번만
assert.equal(A.progress('13').n, 2);
for (let d = 2; d <= 5; d++) { A.win('13', 1, 3, `2026-12-0${d}`); A.win('13', 1, 3, `2026-12-0${d}`); }
assert.equal(A.level('13', 3), 2);
assert.equal(A.progress('13').n, 0);
A.win('13', 1, 3, '2026-12-09'); // 이미 지난 단계의 성공은 세지 않는다
assert.equal(A.progress('13').n, 0);
console.log('core: level passed');

// 5각형 집계: 5판 미만은 점수 없음, 난이도 가중, 오감·표현은 참여
{
  const { summary } = await import('../js/core/ability.js');
  const { set } = await import('../js/core/store.js');
  const rec = (level, score, ts = Date.now()) => ({ completed: true, level, levelMin: 1, levelMax: 3, score, ts });
  const index = [{ id: 'game-a', category: '수' }, { id: 'game-b', category: '글' }, { id: 'game-c', category: '오감·표현' }];
  set('game.game-a.recent', Array.from({ length: 5 }, () => rec(1, 1)));
  set('game.game-b.recent', [rec(1, 1)]);
  set('game.game-c.recent', [rec(1, null), rec(1, null, 0)]);
  const [num, word, , , play] = summary(index);
  assert.equal(num.value, 50);
  assert.equal(word.value, null);
  assert.equal(play.value, 10);
  console.log('core: summary passed');
}
