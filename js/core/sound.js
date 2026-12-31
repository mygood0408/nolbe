// 효과음 (Web Audio). 실로폰 음계 C-D-E-G-A.
// 안드로이드 크롬은 첫 터치 전에 소리를 막으므로, 첫 터치에서 unlockAudio()를 부른다.
let ctx;
const NOTE = { C: 523.25, D: 587.33, E: 659.25, G: 783.99, A: 880 };

export const unlockAudio = () => (ctx ??= new AudioContext()).resume();

function tone(freq, at, dur = 0.35, type = 'triangle', vol = 0.3) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  o.connect(g).connect(ctx.destination);
  o.start(at);
  o.stop(at + dur);
}

function play(notes, gap = 0.12) {
  if (!ctx) return;
  const t = ctx.currentTime;
  notes.forEach((n, i) => tone(NOTE[n], t + i * gap));
}

export const sfx = {
  correct: () => play(['C', 'E', 'G']),
  wrong: () => ctx && tone(330, ctx.currentTime, 0.4, 'sine', 0.15),
  stamp: () => play(['C', 'D', 'E', 'G', 'A'], 0.1),
  note: n => play([n]),
  candy: () => { if (!ctx) return; const t = ctx.currentTime; [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => tone(f, t + i * .055, .22, 'sine', .16)); }, // 뾰로롱
};
