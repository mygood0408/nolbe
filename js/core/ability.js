// 능력치 기록 (GAMES.md 0-1). 판마다 한 번 game.{id}.recent 에 쌓고 최근 20판만 남긴다. 아이 화면에는 보이지 않는다.
// 집계·그래프는 부모 메뉴(6단계)에서 만든다.
import { get, set } from './store.js';

const KEEP = 20;
const NO_SCORE = ['02', '05', '16', '28']; // 마음·표현은 참여(completed)만, 16은 탐색 카드
// 문제 하나에 맞혀야 할 것이 여러 개인 게임: 맞힌 것 ÷ (맞힌 것 + 틀린 동작)
const ITEMS = { '12': r => r.items.length, '17': () => 1, '20_29': r => r.items.length, '22': r => r.diffs.length, '23': r => r.find.length, '31': r => r.dots.length, '32': r => r.left.length };

// result = createGame의 결과, rounds = 이번 판의 문제들
export function score(id, rounds, result) {
  if (NO_SCORE.includes(id)) return null;
  if (rounds.every(r => r.score !== undefined)) return rounds.reduce((a, r) => a + r.score, 0) / rounds.length; // 엔진이 직접 매긴 점수(카드 뒤집기)
  if (ITEMS[id]) {
    const n = rounds.reduce((a, r) => a + ITEMS[id](r), 0);
    return n / (n + result.wrong);
  }
  return result.clean / rounds.length; // 오답도 힌트도 없이 맞힌 비율
}

// 지금 단계. 한 판을 오답 없이 끝내면 성공 1번, 같은 단계에서 10번 성공하면 다음 단계가 열린다.
// 성공은 하루에 2번까지만 센다. 내려가지는 않는다 (부모가 직접 고를 수는 있다).
const NEED = 10, PER_DAY = 2;
const pkey = id => `app.prog.${id}`;
export const progress = id => ({ lv: 1, n: 0, day: '', today: 0, ...get(pkey(id), {}) });

export function level(id, max) {
  const fixed = get(`app.level.${id}`, 0); // 부모가 고른 단계. 0이면 자동
  return Math.min(fixed || progress(id).lv, max);
}

export function win(id, lv, max, today = new Date().toLocaleDateString('sv')) {
  const p = progress(id);
  if (get(`app.level.${id}`, 0) || p.lv !== lv || lv >= max) return;
  if (p.day !== today) { p.day = today; p.today = 0; }
  if (p.today >= PER_DAY) return;
  p.today++;
  if (++p.n >= NEED) { p.lv++; p.n = 0; }
  set(pkey(id), p);
}

export function record(entry) {
  const key = `game.game-${entry.gameId}.recent`;
  // ponytail: 난이도 단계가 생기기 전까지 level은 모두 1
  set(key, [...get(key, []), { ts: Date.now(), level: 1, levelMin: 1, levelMax: 1, ...entry }].slice(-KEEP));
}

export const AXES = ['수', '글', '관찰·집중', '논리·순서', '마음·표현'];
const MIN = 5, GOAL = 10, DAYS = 14; // 초기값(CLAUDE.md §13-12)
const PLAY = '마음·표현';

// 5각형 값 (CLAUDE.md §8-4). index = games/index.json. value가 null이면 데이터가 적어 점수를 보여 주지 않는다.
export function summary(index, now = Date.now()) {
  return AXES.map(axis => {
    const all = index.filter(g => g.category === axis).flatMap(g => get(`game.${g.id}.recent`, [])).filter(r => r.completed);
    if (axis === PLAY) {
      const n = all.filter(r => now - r.ts <= DAYS * 864e5).length;
      return { axis, n, value: Math.min(100, Math.round(n / GOAL * 100)), play: true };
    }
    const last = all.filter(r => r.score !== null).sort((x, y) => x.ts - y.ts).slice(-KEEP);
    if (last.length < MIN) return { axis, n: last.length, value: null };
    // 난이도 단계가 없는 게임은 가중 없이(비율 1) 계산한다
    const ratio = r => r.levelMax > r.levelMin ? (r.level - r.levelMin) / (r.levelMax - r.levelMin) : 1;
    return { axis, n: last.length, value: Math.round(last.reduce((s, r) => s + r.score * (.5 + .5 * ratio(r)), 0) / last.length * 100) };
  });
}
