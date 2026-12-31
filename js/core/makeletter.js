// 글자 만들기(40) 문제 만들기. 1~3단계: 첫 글자(받침 없음)를 자음·모음 카드 3·4·6장으로, 4단계: 받침 있는 글자를 카드 6장으로,
// 5단계: 받침 없는 두 글자 낱말을 카드 8장으로. 정답 조각은 모눈종이 칸에 끌어 넣고, 칸 안의 제자리에 붙는다.
import { split, shuffle } from '../engine/util.js';
import { NAME } from '../engine/jamo.js';

const CONS = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'], VOW = [...'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ'];
const eul = s => ((s.charCodeAt(s.length - 1) - 0xAC00) % 28 ? '을' : '를');
// 칸 안에서 각 조각이 차지하는 구역 [위, 오른쪽, 아래, 왼쪽] (%). 완성된 글자를 칸에 크게 그려 두고, 조각을 놓으면 그 구역만 보인다.
// 그래서 놓은 글자는 제시어 글자와 똑같은 모양이 된다.
const WHERE = {
  right: { c: [0, 38, 0, 0], v: [0, 0, 0, 62] },
  below: { c: [0, 0, 50, 0], v: [50, 0, 0, 0] },
  rightF: { c: [0, 35, 40, 0], v: [0, 0, 40, 65], f: [60, 0, 0, 0] },
  belowF: { c: [0, 0, 53, 0], v: [47, 0, 22, 0], f: [78, 0, 0, 0] },
};

// 글자 하나 → { 칸 모양, 조각 목록(자음·모음·받침 순서) }
function grid(ch) {
  const [c, v, f] = split(ch), kind = ('ㅗㅛㅜㅠㅡ'.includes(v) ? 'below' : 'right') + (f ? 'F' : '');
  const parts = [['c', c], ['v', v], ...(f ? [['f', f]] : [])];
  return { parts, kind, slots: parts.map(([role, key]) => ({ key, role, at: WHERE[kind][role] })) };
}

// 문제 하나의 말: 낱말 줄 [그림, 낱말, 몇 번째 글자]
export function say(word, k, two) {
  const s = word[k], g = two ? word.split('').map(grid) : [grid(s)];
  const names = g.flatMap(x => x.parts.map(([, ch]) => NAME[ch])).join(', ');
  const ask = two || word.length === 1 ? word : `${word}의 ${s}`;
  return {
    prompt: { say: `${ask}${eul(two || word.length === 1 ? word : s)} 만들어 볼까?` },
    hint: { say: `${names}${eul(names)} 칸에 넣어 봐.` },
    praise: two || word.length === 1 ? { say: `${word}, 잘했어!` } : { say: `${word}의 '${s}', 잘했어!`, voice: `${word}의 ${s}, 잘했어!` },
  };
}

const kind = lv => (lv <= 3 ? 'open' : lv === 4 ? 'closed' : 'two');

export function build(def, lv) {
  const two = lv === 5, n = def.cards[lv - 1];
  return shuffle(def.words[kind(lv)]).slice(0, 5).map(([pic, word, k]) => {
    const gs = two ? word.split('').map(grid) : [grid(word[k])];
    const need = gs.flatMap(g => g.parts.map(([, ch]) => ch));
    const left = n - need.length, nc = Math.ceil(left / 2);
    const pick = (pool, m) => shuffle(pool.filter(ch => !need.includes(ch))).slice(0, m);
    const pieces = [...need, ...pick(CONS, nc), ...pick(VOW, left - nc)].map(ch => ({ key: ch, pic: ch, label: ch }));
    const at = two ? [[340, 40, 250, 250], [610, 40, 250, 250]] : [[896, 40, 290, 290]];
    return {
      ...say(word, k, two), layout: 'syl', two, goal: two ? word : word[k], word: `${pic} ${word}`, pieces,
      targets: gs.map((g, i) => ({ label: '모눈종이 칸', ch: two ? word[i] : word[k], need: g.parts.reduce((a, [, ch]) => ({ ...a, [ch]: (a[ch] ?? 0) + 1 }), {}), slots: g.slots, kind: g.kind, at: at[i] })),
    };
  });
}

// 소리로 읽을 모든 문장 (녹음용)
export const lines = def => ['open', 'closed', 'two'].flatMap(t => def.words[t].flatMap(([, w, k]) => {
  const r = say(w, k, t === 'two');
  return [r.prompt, r.hint, r.praise];
}));
