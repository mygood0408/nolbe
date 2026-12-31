// localStorage 래퍼. GitHub Pages는 같은 계정의 다른 앱과 저장소를 같이 쓰므로 키 앞에 접두어를 붙인다.
const P = 'nolbe.';

export function get(key, fallback) {
  const raw = localStorage.getItem(P + key);
  if (raw === null) return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}

export const set = (key, value) => localStorage.setItem(P + key, JSON.stringify(value));

// 기기 시간 기준 YYYY-MM-DD
export const today = (d = new Date()) => d.toLocaleDateString('sv-SE');

// 2026-12-21 번호 옮김(18·22·23·27 → 40~43): 옛 기록을 새 번호로 한 번만 옮긴다. 옛 번호는 새 게임이 쓴다.
// 2026-12-23 요청: 도장과 쿠폰을 한 번 처음으로 되돌린다. 기기마다 새 버전을 처음 열 때 한 번만.
export function resetStamps() {
  if (get('app.stampReset', '') === '2026-12-23') return;
  set('app.stamps', []); set('app.coupons', []); set('app.book', 1); localStorage.removeItem(`${P}app.bookSeen`);
  set('app.stampReset', '2026-12-23');
}

// 한글 따라 쓰기에서 '선 긋기' 역이 빠져 모음이 1단계가 되었다: 저장된 단계를 한 칸 당긴다 (한 번만)
export function shiftHangul() {
  if (get('app.hangulShift', false)) return;
  const s = get('hangul.stage', 1);
  if (s > 1) set('hangul.stage', Math.min(5, s - 1));
  set('app.hangulShift', true);
}

export function renumber() {
  if (get('app.renumbered', false)) return;
  for (const [a, b] of [[18, 40], [22, 41], [23, 42], [27, 43]]) {
    for (const k of Object.keys(localStorage).filter(k => k.startsWith(`${P}game.game-${a}.`))) {
      localStorage.setItem(k.replace(`game-${a}.`, `game-${b}.`), localStorage.getItem(k));
      localStorage.removeItem(k);
    }
  }
  set('app.renumbered', true);
}

// 안내 캐릭터 (부모 설정)
export const FACES = { rabbit: '🐰', bear: '🐻', cat: '🐱' };
export const face = () => FACES[get('app.character', 'rabbit')] ?? FACES.rabbit;
