// 한 판 진행 (화면과 분리된 순수 로직)
// def.rounds 를 차례로 풀고, 각 문제를 첫 시도에 맞혔는지 센다.
export function createGame(def) {
  let i = 0, firstTry = 0, clean = 0, correct = 0, wrong = 0, missed = 0, hinted = false;
  return {
    get index() { return i; },
    get total() { return def.rounds.length; },
    get current() { return def.rounds[i]; },
    // 힌트를 본 문제는 능력치 기록의 '첫 시도'에서 뺀다 (도장 기준 firstTry는 그대로)
    hinted() { hinted = true; },
    get result() { return { firstTry, clean, correct, wrong }; },
    answer(ok) {
      if (!ok) { wrong++; return { type: 'wrong', misses: ++missed }; }
      correct++;
      if (!missed) firstTry++;
      if (!missed && !hinted) clean++;
      i++;
      missed = 0;
      hinted = false;
      return i < def.rounds.length
        ? { type: 'next' }
        : { type: 'done', result: { firstTry, clean, correct, wrong } };
    },
  };
}
