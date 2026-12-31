// 부모 메뉴 (부모-A): 왼쪽 능력치 5각형, 오른쪽 항목 목록. 항목을 누르면 그 옆에 세부 항목이 나온다.
import { get, set, FACES } from '../core/store.js';
import { hasPin, setLimit } from '../core/progress.js';
import { go, GAMES } from '../main.js';
import { newPin } from './lock.js';
import { summary, progress } from '../core/ability.js';
import { STAGES, stage } from '../core/hangul.js';

// 제한 값: [기본, 한 칸, 최소, 최대, 단위]
const RANGE = { minutes: [30, 5, 5, 180, '분'], plays: [5, 1, 1, 30, '판'] };
const LEVELED = [['10_14', '꼬마 가게'], ['13', '패턴 기차'], ['35', '사탕 나눠 담기'], ['37', '손가락 놀이'], ['38', '달려라 토끼'], ['39', '주문 받기'], ['17', '첫소리 찾기'], ['40', '글자 만들기'], ['18', '그림 글자 짝']];
const LEVELS = { '10_14': 2, '13': 3, '35': 3, '37': 2, '38': 2, '39': 3, '17': 5, '40': 5, '18': 5 };
const ITEMS = [['ability', '📊 성장 기록'], ['child', '🧒 아이'], ['sound', '🔊 소리'], ['study', '📚 학습 단계'], ['run', '🐇 토끼 속도'], ['time', '⏰ 이용 시간'], ['pin', '🔑 비밀번호']];

let tab = 'ability';

const seg = (attr, cur, opts) =>
  `<div class="seg">${opts.map(([v, label]) => `<button data-${attr}="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${label}</button>`).join('')}</div>`;

// 값이 없는 축(데이터 부족)은 점을 찍지 않고 이름을 흐리게 쓴다
function radar(sum) {
  const at = (i, r) => { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; return [(Math.cos(a) * r).toFixed(1), (Math.sin(a) * r).toFixed(1)]; };
  const ring = r => sum.map((_, i) => at(i, r).join(',')).join(' ');
  const have = sum.map((s, i) => s.value === null ? null : at(i, s.value)).filter(Boolean);
  return `<svg viewBox="-190 -160 380 310" role="img" aria-label="영역별 그래프">
    ${[25, 50, 75, 100].map(r => `<polygon class="ring" points="${ring(r)}"/>`).join('')}
    <polygon class="val" points="${have.map(p => p.join(',')).join(' ')}"/>
    ${have.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('')}
    ${sum.map((s, i) => { const [x, y] = at(i, 128); return `<text x="${x}" y="${y}"${s.value === null ? ' class="none"' : ''}>${s.axis}<tspan x="${x}" dy="17">${s.value === null ? '데이터 적음' : s.play ? `참여 ${s.value}` : s.value}</tspan></text>`; }).join('')}</svg>`;
}

const PAGES = {
  ability(sum) {
    const react = get('game.game-38.recent', []).map(r => r.react).filter(Boolean);
    const least = sum.filter(s => s.value !== null).sort((a, b) => a.value - b.value)[0];
    return `${sum.map(s => `<p><b>${s.axis}</b> ${s.value === null ? `아직 데이터가 적어요 (${s.n}판)` : s.play ? `최근 2주 참여 ${s.n}판` : `${s.value}점 · 최근 ${s.n}판`}</p>`).join('')}
      <p>⚡ 반응속도 ${react.length ? `${(react.reduce((a, v) => a + v, 0) / react.length / 1000).toFixed(1)}초` : '기록 없음'} <small>(달려라 토끼)</small></p>
      ${least ? `<p class="note">${least.axis} 영역은 더 해 볼 수 있어요.</p>` : ''}`;
  },
  child: () => `<label class="row">아이 이름<input class="inp name" maxlength="10" placeholder="이름"></label>
    <div class="row">안내 캐릭터${seg('face', get('app.character', 'rabbit'), Object.entries(FACES))}</div>`,
  sound: () => `<div class="row">음성${seg('voice', get('app.voiceMode', 'recorded'), [['recorded', '녹음 음성'], ['tts', '기계 음성']])}</div>
    <p class="note">아이 이름은 글자로만 나오고 녹음 음성은 읽지 않아요.</p>`,
  study: () => `<div class="row">한글 ${seg('hangul', stage(), STAGES.map(([pic], i) => [i + 1, i + 1]))}</div>
    <p class="note">${stage()}단계 · ${STAGES[stage() - 1][1]}</p>
    ${LEVELED.map(([id, name]) => `<div class="row small">${name}<small> ${progress(id).lv}단계 ${progress(id).n}/10</small>${seg(`lv="${id}" data-v`, get(`app.level.${id}`, 0), [[0, '자동'], ...Array.from({ length: LEVELS[id] }, (_, i) => [i + 1, i + 1])])}</div>`).join('')}`,
  run: () => `<div class="row">달리는 속도${seg('speed', get('settings.speed', 'slow'), [['slow', '느림'], ['normal', '보통'], ['fast', '조금 빠름']])}</div>`,
  time() {
    const limit = get('app.limit', { mode: 'off', value: 0 }), r = RANGE[limit.mode];
    return `<div class="row">이용 제한${seg('mode', limit.mode, [['off', '끄기'], ['minutes', '시간'], ['plays', '판 수']])}</div>
      ${r ? `<div class="row">${limit.mode === 'minutes' ? '하루 이용 시간' : '하루 판 수'}
      <div class="seg"><button data-step="-1" aria-label="줄이기">−</button><button class="on">${limit.value}${r[4]}</button><button data-step="1" aria-label="늘리기">+</button></div></div>` : ''}`;
  },
  pin: () => `<div class="row">부모 비밀번호 (4자리)<div class="seg"><button data-pin="1">${hasPin() ? '바꾸기' : '정하기'}</button></div></div>`,
};

export default function settings(root) {
  const sum = summary(GAMES);
  root.innerHTML = `<div class="scr"><div class="hd"><button class="back" aria-label="처음으로">←</button>⚙️ 부모 설정</div>
  <div class="parent">
    <div class="graph">${radar(sum)}<p class="note">참고용입니다. 진단이 아닙니다.</p></div>
    <nav>${ITEMS.map(([k, label]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${label}</button>`).join('')}</nav>
    <div class="detail">${PAGES[tab](sum)}</div>
  </div></div>`;

  const name = root.querySelector('.name');
  const keep = () => { if (name) set('app.childName', name.value.trim()); };
  if (name) { name.value = get('app.childName', ''); name.onchange = keep; }

  root.querySelector('.scr').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    keep();
    if (b.classList.contains('back')) return go('home');
    if (d.tab) tab = d.tab;
    else if (d.face) set('app.character', d.face);
    else if (d.voice) set('app.voiceMode', d.voice);
    else if (d.hangul) set('hangul.stage', +d.hangul);
    else if (d.lv) set(`app.level.${d.lv}`, +d.v);
    else if (d.speed) set('settings.speed', d.speed);
    else if (d.mode) {
      const apply = () => { setLimit(d.mode, RANGE[d.mode]?.[0] ?? 0); settings(root); };
      // 비밀번호 없이 제한을 켜면 풀 방법이 없으므로 먼저 정하게 한다
      return d.mode !== 'off' && !hasPin() ? newPin(apply) : apply();
    } else if (d.step) {
      const limit = get('app.limit', { mode: 'off', value: 0 }), [, step, min, max] = RANGE[limit.mode];
      setLimit(limit.mode, Math.max(min, Math.min(max, limit.value + step * d.step)));
    } else if (d.pin) return newPin(() => settings(root));
    else return;
    settings(root);
  };
}
