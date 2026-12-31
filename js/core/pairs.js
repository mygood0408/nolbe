// 그림-글자 짝(18) 문제 만들기. 1~3단계: 두 글자 낱말 그림 3·4·5장, 4단계: 세 글자 낱말 4장, 5단계: 두·세 글자 섞어 6장.
// 한 판 안에서는 첫 글자가 같은 낱말을 함께 내지 않는다 (소리로 구별이 안 되므로).
import { shuffle } from '../engine/util.js';

const kinds = lv => (lv <= 3 ? ['two'] : lv === 4 ? ['three'] : ['two', 'three']);

function pickRound(def, lv, n) {
  const k = kinds(lv), used = new Set(), out = [];
  const take = (list, m) => { for (const w of shuffle(list)) if (m > 0 && !used.has(w[0][0])) { used.add(w[0][0]); out.push(w); m--; } };
  if (k.length === 2) { take(def.words.three, Math.ceil(n / 2)); take(def.words.two, n - out.length); } else take(def.words[k[0]], n);
  return shuffle(out);
}

export function build(def, lv) {
  const n = def.cards[lv - 1];
  return Array.from({ length: 4 }, () => {
    const words = pickRound(def, lv, n);
    return { prompt: def.prompt, hint: def.hint, praise: def.praise, columns: true, words: true,
      left: words.map(([w]) => ({ pic: w, key: w, label: w })), right: words.map(([w, pic]) => ({ pic, key: w, label: w })) };
  });
}

// 소리로 읽을 문장: 안내 3개와 낱말들
export const lines = def => [def.prompt, def.hint, def.praise, ...Object.values(def.words).flat().map(([w]) => ({ say: w }))];
