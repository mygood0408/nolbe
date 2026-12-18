// 게임 기록, 도장·스티커북·쿠폰, 이용 제한·부모 비밀번호
import { get, set, today } from './store.js';

export const BOOK_SIZE = 20;

// "2026-12-08" → "12/8", long이면 "12월 8일"
export function md(date, long = false) {
  const [, m, d] = date.split('-').map(Number);
  return long ? `${m}월 ${d}일` : `${m}/${d}`;
}

const bump = (key, n) => set(key, get(key, 0) + n);

// ---------- 도장 ----------

// 도장 1개. 20칸이 차면 쿠폰 1장을 쌓고 다음 권으로 넘어간다.
// 반환값 stamps는 방금 도장까지 포함한 그 권의 도장 목록(넘김 연출에 사용).
export function addStamp(date = today()) {
  const book = get('app.book', 1);
  const stamps = [...get('app.stamps', []), date];
  if (stamps.length < BOOK_SIZE) {
    set('app.stamps', stamps);
    return { book, stamps, bookDone: false };
  }
  set('app.coupons', [...get('app.coupons', []), { book, date }]);
  set('app.book', book + 1);
  set('app.stamps', []);
  return { book, stamps, bookDone: true };
}

// 한 판 끝. firstTry(첫 시도에 맞힌 수)가 passScore 이상이면 도장.
export function finishGame(id, { firstTry, correct, wrong }, passScore) {
  bump(`game.${id}.plays`, 1);
  bump(`game.${id}.correct`, correct);
  bump(`game.${id}.wrong`, wrong);
  const u = usage();
  u.plays += 1;
  set('app.today', u);
  const passed = firstTry >= passScore;
  return passed ? { passed, ...addStamp() } : { passed };
}

export const hasPlayed = id => get(`game.${id}.plays`, 0) > 0;

// ---------- 이용 제한 ----------

// 날짜가 바뀌면 사용량은 자동으로 0
export function usage() {
  const u = get('app.today', null);
  const d = today();
  return u && u.date === d ? u : { date: d, seconds: 0, plays: 0 };
}

export function addSeconds(s) {
  const u = usage();
  u.seconds += s;
  set('app.today', u);
}

export function isLocked() {
  const { mode, value } = get('app.limit', { mode: 'off', value: 0 });
  const u = usage();
  if (mode === 'minutes') return u.seconds >= value * 60;
  if (mode === 'plays') return u.plays >= value;
  return false;
}

// 비밀번호 없이 제한을 켜면 잠긴 뒤 풀 방법이 없으므로 막는다.
export function setLimit(mode, value) {
  if (mode !== 'off' && !get('app.parentPin')) throw new Error('부모 비밀번호를 먼저 정해야 합니다');
  set('app.limit', { mode, value });
}

// ---------- 부모 비밀번호 ----------

async function hash(pin) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nolbe:' + pin));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export const hasPin = () => !!get('app.parentPin');
export const setPin = async pin => set('app.parentPin', await hash(pin));
export const checkPin = async pin => hasPin() && (await hash(pin)) === get('app.parentPin');

// 맞으면 그날 사용량을 0으로 리셋
export async function unlock(pin) {
  if (!(await checkPin(pin))) return false;
  set('app.today', { date: today(), seconds: 0, plays: 0 });
  return true;
}
