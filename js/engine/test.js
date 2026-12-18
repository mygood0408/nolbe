// 1단계 확인용 임시 엔진: 색 동그라미 중 정답을 터치. 2단계에서 엔진 A로 바뀐다.
export function mount(el, round, onAnswer) {
  const items = [...round.items].sort(() => Math.random() - 0.5);
  el.innerHTML = `<div class="balls">${items.map((it, i) =>
    `<button class="ball" data-i="${i}" style="background:${it.color}" aria-label="${it.label}"></button>`).join('')}</div>`;
  el.onclick = e => {
    const b = e.target.closest('.ball');
    if (!b) return;
    const ok = !!items[b.dataset.i].answer;
    if (!ok) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
    onAnswer(ok);
  };
  return {
    hint: on => el.querySelectorAll('.ball').forEach((b, i) => b.classList.toggle('hl', on && !!items[i].answer)),
  };
}
