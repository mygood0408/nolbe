// 엔진 공용 도구
export function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// #app이 scale로 줄어 있으므로 화면 좌표를 게임 영역(el) 기준 1280×800 좌표로 바꾼다
const scale = el => el.getBoundingClientRect().width / el.offsetWidth;
export function point(el, e) {
  const r = el.getBoundingClientRect(), k = scale(el);
  return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
}
export function box(el, node) {
  const r = el.getBoundingClientRect(), b = node.getBoundingClientRect(), k = scale(el);
  const x = (b.left - r.left) / k, y = (b.top - r.top) / k, w = b.width / k, h = b.height / k;
  return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
}
// 점에서 상자 가장자리까지 거리 (안에 있으면 0)
export const gap = ([x, y], b) => Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h));

export function shake(node) {
  node.classList.remove('shake');
  void node.offsetWidth;
  node.classList.add('shake');
}
