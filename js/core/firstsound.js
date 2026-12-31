// 첫소리 찾기(17) 문제 만들기. 1~3단계: 자음으로 시작하는 말(카드 3·4·5장), 4·5단계: 글자('가')로 시작하는 말(카드 4·5장).
// 정답은 문제 파일의 items, 나머지 카드는 pool에서 첫소리가 다른 말로 채운다.
import { pickLearned } from './learn.js';
import { shuffle } from '../engine/util.js';

const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const ini = w => INITIALS[Math.floor((w.charCodeAt(0) - 0xAC00) / 588)];

export function build(def, lv) {
  const syl = lv >= 4, n = def.cards[lv - 1];
  const base = syl ? shuffle(def.syllables).slice(0, 5) : pickLearned(def.rounds, 5);
  return base.map(r => {
    const ans = r.items.filter(i => i.answer);
    const rest = def.pool.filter(w => syl ? w.word[0] !== r.syl : ini(w.word) !== r.jamo);
    // 글자 단계는 첫 자음이 같은 말(가 ↔ 고래)을 먼저 섞어 모음을 들어야 풀리게 한다
    const near = syl ? shuffle(rest.filter(w => ini(w.word) === ini(r.syl))) : [];
    const far = shuffle(rest.filter(w => !near.includes(w)));
    const more = [...near.slice(0, Math.ceil((n - ans.length) / 2)), ...far].slice(0, n - ans.length);
    return { ...r, same: true, count: true, items: [...ans, ...more] };
  });
}
