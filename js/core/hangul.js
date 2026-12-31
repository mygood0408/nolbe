// 19+33 한글 따라 쓰기의 6단계 (HANGUL_STAGES.md). 순서는 교과서 순서, 보조 수준 L1~L4는 글자마다 따로 쌓는다.
import { get, set } from './store.js';
import { learnWritten } from './learn.js';
import { compose } from './syllable.js';

export const STAGES = [['ㅏ', '모음'], ['ㄱ', '자음'], ['가', '글자'], ['우유', '낱말'], ['⭐', '내 이름']]; // 선 긋기는 '길 미로 탈출'(44번) 게임으로 옮겼다
export const NEED = 10; // 한 단계에서 잘 쓴 글자가 이만큼 쌓이면 다음 단계
export const PICK_SAY = '어느 역에서 시작할까?';
export const AGAIN = '이번엔 같이 해 볼까?', START_HERE = '여기서 시작해 볼까?';
const PER = 3; // 한 판에 쓰는 개수

const VOWELS = [...'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ'], CONSONANTS = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'];
// 받침·쌍자음·ㅐㅔㅘ가 없는 낱말
const WORDS = ['아이', '오이', '우유', '여우', '나비', '모자', '바지', '기차', '포도', '구두', '두부', '오리', '아기', '고기', '지구', '나무', '자두', '우주', '사자', '하마', '가지', '다리', '토마토', '고구마'];

const writeRound = item => ({ item, pick: [item] });

// 단계별 전체 목록. 4단계는 모음 묶음 순서(ㅏ → ㅓㅣ → ㅗㅜㅡ → ㅑㅕㅛㅠ)로 14자음
export const ITEMS = {
  1: VOWELS.map(v => compose('ㅇ', v)),
  2: CONSONANTS,
  3: [...'ㅏㅓㅣㅗㅜㅡㅑㅕㅛㅠ'].flatMap(v => CONSONANTS.map(c => compose(c, v))),
  4: WORDS, // ponytail: 배운 자모 필터 없음(처음엔 배운 것이 없어 빈다). 낱말이 늘면 requires로 거른다
  5: [],
};
const round = (stage, item) => writeRound(item);

export const stage = () => get('hangul.stage', 1);
export const assistOf = item => level(item);
const level = item => get(`hangul.assist.${item}`, 1);
const top = () => 4;
const done = (s, item) => level(item) >= 3;

// 이번 판에 쓸 것: 아직 L3에 못 간 것부터 순서대로, 다 했으면 아무거나
export function rounds(s) {
  set('hangul.stage', s);
  if (s === 5) return [{ name: true, pick: WORDS.slice(0, 8), item: 'name', assist: level('name'), hide: true }];
  const left = ITEMS[s].filter(i => !done(s, i));
  // 다시 하면 지난번과 다른 것이 나온다: 지난번에 쓴 것은 빼고 (모자라면 어쩔 수 없이 포함)
  const last = get(`hangul.last.${s}`, []);
  const fresh = left.filter(i => !last.includes(i));
  const pool = fresh.length >= PER ? fresh : left;
  // 같은 글자만 나오지 않게: 아직 덜 쓴 것 중에서 무작위로 (모음 1단계만 교과서 순서)
  const mixed = a => [...a].sort(() => Math.random() - .5);
  const chosen = (s === 1 ? (pool.length ? pool : ITEMS[s]) : mixed(pool.length ? pool : ITEMS[s])).slice(0, PER);
  set(`hangul.last.${s}`, chosen);
  return chosen.map(item => {
    const intro = get(`hangul.streak.${item}`, 0) === 'down' ? AGAIN : undefined;
    return { ...round(s, item), assist: level(item), intro, hide: true };
  });
}

export const progress = s => get(`hangul.prog.${s}`, 0);

// 한 글자를 끝낼 때마다. clean = 힌트 없이, 쓰기 순서 맞게, 길 안에 85% 이상 쓴 것.
// clean이 10번 쌓이면 다음 단계. 보조 수준: clean 3번이면 한 수준 위로, 아닌 것이 2번 이어지면 한 수준 아래로
export function report(s, { item, assist }, hinted) {
  const key = `hangul.streak.${item}`, before = get(key, 0);
  let n = typeof before === 'number' ? before : 0;
  n = hinted ? Math.min(n, 0) - 1 : Math.max(n, 0) + 1;
  let next = assist;
  if (n >= 3 && assist < top()) { next++; n = 0; }
  if (n <= -2 && assist > 1) { next--; n = 'down'; }
  set(key, n);
  set(`hangul.assist.${item}`, next);
  if (s === 1) learnWritten(VOWELS[ITEMS[1].indexOf(item)]);
  if (s > 0 && !hinted) {
    set(`hangul.prog.${s}`, progress(s) + 1);
    if (progress(s) >= NEED && s < STAGES.length && stage() === s) set('hangul.stage', s + 1); // 기차가 다음 역으로
  }
}

// 녹음할 문장을 만들기 위한 전체 문제
export const all = () => Object.keys(ITEMS).flatMap(s => ITEMS[s].map(i => round(+s, i)));
