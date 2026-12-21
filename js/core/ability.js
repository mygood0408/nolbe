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

export function record(entry) {
  const key = `game.game-${entry.gameId}.recent`;
  // ponytail: 난이도 단계가 생기기 전까지 level은 모두 1
  set(key, [...get(key, []), { ts: Date.now(), level: 1, levelMin: 1, levelMax: 1, ...entry }].slice(-KEEP));
}
