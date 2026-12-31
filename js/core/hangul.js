// 19+33 한글 따라 쓰기의 6단계 (HANGUL_STAGES.md). 순서는 교과서 순서, 보조 수준 L1~L4는 글자마다 따로 쌓는다.
import { get, set } from './store.js';
import { learnWritten } from './learn.js';
import { compose } from './syllable.js';

export const STAGES = [['〰️', '선 긋기'], ['ㅏ', '모음'], ['ㄱ', '자음'], ['가', '글자'], ['우유', '낱말'], ['⭐', '내 이름']];
export const PICK_SAY = '어느 역에서 시작할까?';
export const AGAIN = '이번엔 같이 해 볼까?', START_HERE = '여기서 시작해 볼까?';
const PER = 3; // 한 판에 쓰는 개수

const VOWELS = [...'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ'], CONSONANTS = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'];
// 받침·쌍자음·ㅐㅔㅘ가 없는 낱말
const WORDS = ['아이', '오이', '우유', '여우', '나비', '모자', '바지', '기차', '포도', '구두', '두부', '오리', '아기', '고기', '지구', '나무', '자두', '우주', '사자', '하마', '가지', '다리', '토마토', '고구마'];

const circle = (from, to) => Array.from({ length: 33 }, (_, i) => { const t = from + (to - from) * i / 32; return [150 + 100 * Math.cos(t), 150 + 100 * Math.sin(t)]; });
const SHAPES = [
  ['가로선', [[40, 150], [260, 150]]], ['세로선', [[150, 40], [150, 260]]],
  ['비스듬한 선', [[60, 60], [240, 240]]], ['반대로 비스듬한 선', [[240, 60], [60, 240]]],
  ['물결선', Array.from({ length: 41 }, (_, i) => [30 + i * 6, 150 - 50 * Math.sin(i / 40 * Math.PI * 4)])],
  ['무지개', circle(Math.PI, Math.PI * 2)], ['동그라미', circle(-Math.PI / 2, -Math.PI * 2.5)],
  ['네모', [[60, 60], [240, 60], [240, 240], [60, 240], [60, 60]]], ['꺾은선', [[60, 60], [240, 60], [240, 250]]],
];
const eul = w => ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? '을' : '를');
const shapeRound = ([name, pts]) => ({
  item: name, lines: [pts],
  prompt: { say: `${name}${eul(name)} 따라 그어 볼까?` }, hint: { say: '번호 동그라미에서 시작해서 점선 화살표를 따라가 봐.' }, praise: { say: '우와, 잘 그었어!' },
});
const writeRound = item => ({ item, pick: [item] });

// 단계별 전체 목록. 4단계는 모음 묶음 순서(ㅏ → ㅓㅣ → ㅗㅜㅡ → ㅑㅕㅛㅠ)로 14자음
export const ITEMS = {
  1: SHAPES.map(s => s[0]),
  2: VOWELS.map(v => compose('ㅇ', v)),
  3: CONSONANTS,
  4: [...'ㅏㅓㅣㅗㅜㅡㅑㅕㅛㅠ'].flatMap(v => CONSONANTS.map(c => compose(c, v))),
  5: WORDS, // ponytail: 배운 자모 필터 없음(처음엔 배운 것이 없어 빈다). 낱말이 늘면 requires로 거른다
  6: [],
};
const round = (stage, item) => (stage === 1 ? shapeRound(SHAPES.find(s => s[0] === item)) : writeRound(item));

export const stage = () => get('hangul.stage', 1);
export const assistOf = item => level(item);
const level = item => get(`hangul.assist.${item}`, 1);
const top = s => (s === 1 ? 2 : 4); // 선 긋기는 L1~L2
const done = (s, item) => level(item) >= Math.min(3, top(s));

// 이번 판에 쓸 것: 아직 L3(선 긋기는 L2)에 못 간 것부터 순서대로, 다 했으면 아무거나
export function rounds(s) {
  set('hangul.stage', s);
  if (s === 6) return [{ name: true, pick: WORDS.slice(0, 8), item: 'name', assist: level('name') }];
  const left = ITEMS[s].filter(i => !done(s, i));
  // 다시 하면 지난번과 다른 것이 나온다: 지난번에 쓴 것은 빼고 (모자라면 어쩔 수 없이 포함)
  const last = get(`hangul.last.${s}`, []);
  const fresh = left.filter(i => !last.includes(i));
  const pool = fresh.length >= PER ? fresh : left;
  const chosen = (pool.length ? pool : [...ITEMS[s]].sort(() => Math.random() - .5)).slice(0, PER);
  set(`hangul.last.${s}`, chosen);
  return chosen.map(item => {
    const intro = get(`hangul.streak.${item}`, 0) === 'down' ? AGAIN : undefined;
    return { ...round(s, item), assist: level(item), intro };
  });
}

// 한 글자를 끝낼 때마다. 힌트 없이 3번이면 한 수준 위로, 힌트를 본 것이 2번 이어지면 한 수준 아래로
export function report(s, { item, assist }, hinted) {
  const key = `hangul.streak.${item}`, before = get(key, 0);
  let n = typeof before === 'number' ? before : 0;
  n = hinted ? Math.min(n, 0) - 1 : Math.max(n, 0) + 1;
  let next = assist;
  if (n >= 3 && assist < top(s)) { next++; n = 0; }
  if (n <= -2 && assist > 1) { next--; n = 'down'; }
  set(key, n);
  set(`hangul.assist.${item}`, next);
  if (s === 2) learnWritten(VOWELS[ITEMS[2].indexOf(item)]);
  if (s > 0 && s < 6 && ITEMS[s].every(i => done(s, i))) set('hangul.stage', s + 1); // 기차가 다음 역으로
}

// 녹음할 문장을 만들기 위한 전체 문제
export const all = () => Object.keys(ITEMS).flatMap(s => ITEMS[s].map(i => round(+s, i)));
