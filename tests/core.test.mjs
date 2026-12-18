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
assert.deepEqual(end, { type: 'done', result: { firstTry: 2, correct: 3, wrong: 1 } });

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

// 9. 도장 날짜 표시
assert.equal(P.md('2026-12-08'), '12/8');
assert.equal(P.md('2026-01-18', true), '1월 18일');

console.log('core: all checks passed');
