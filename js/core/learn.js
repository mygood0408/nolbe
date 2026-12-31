// 학습 상태 저장소 (CLAUDE.md §10). 단계별 출제 필터와 승급 규칙은 해당 게임을 고칠 때 붙인다.
import { get, set } from './store.js';

export const hangulStage = () => get('hangul.stage', 1); // 1~5
export const mathStage = () => get('math.stage', 2);     // 2~6
export const learned = kind => get(`hangul.learned.${kind}`, []); // jamo | syllables | words

// 배운 자음의 문제를 먼저, 모자라면 아직 안 배운 것으로 채운다. 순서는 섞는다
export function pickLearned(rounds, n) {
  const known = learned('jamo'), mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
  return mix([...mix(rounds.filter(r => known.includes(r.jamo))), ...mix(rounds.filter(r => !known.includes(r.jamo)))].slice(0, n));
}

// 따라 쓴 것을 배운 것으로 모은다. 숫자는 한글이 아니므로 넣지 않는다.
export function learnWritten(text) {
  if (!/^[ㄱ-ㅣ가-힣]+$/.test(text)) return;
  const kind = text.length > 1 ? 'words' : /[가-힣]/.test(text) ? 'syllables' : 'jamo';
  if (!learned(kind).includes(text)) set(`hangul.learned.${kind}`, [...learned(kind), text]);
}
