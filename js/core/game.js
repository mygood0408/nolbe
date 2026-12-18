// 한 판 진행 (화면과 분리된 순수 로직)
// def.rounds 를 차례로 풀고, 각 문제를 첫 시도에 맞혔는지 센다.
export function createGame(def) {
  let i = 0, firstTry = 0, correct = 0, wrong = 0, missed = false;
  return {
    get index() { return i; },
    get total() { return def.rounds.length; },
    get current() { return def.rounds[i]; },
    answer(ok) {
      if (!ok) { wrong++; missed = true; return { type: 'wrong' }; }
      correct++;
      if (!missed) firstTry++;
      i++;
      missed = false;
      return i < def.rounds.length
        ? { type: 'next' }
        : { type: 'done', result: { firstTry, correct, wrong } };
    },
  };
}
