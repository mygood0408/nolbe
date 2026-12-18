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
