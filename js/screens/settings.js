// 부모 설정: 아이 이름, 캐릭터, 음성, 이용 제한, 부모 비밀번호
import { get, set } from '../core/store.js';
import { hasPin, setLimit } from '../core/progress.js';
import { go } from '../main.js';
import { newPin } from './lock.js';

// 제한 값: [기본, 한 칸, 최소, 최대, 단위]
const RANGE = { minutes: [30, 5, 5, 180, '분'], plays: [5, 1, 1, 30, '판'] };

export default function settings(root) {
  const limit = get('app.limit', { mode: 'off', value: 0 });
  const voice = get('app.voiceMode', 'recorded');
  const seg = (attr, cur, opts) =>
    `<div class="seg">${opts.map(([v, label]) => `<button data-${attr}="${v}" class="${v === cur ? 'on' : ''}">${label}</button>`).join('')}</div>`;
  const r = RANGE[limit.mode];

  root.innerHTML = `<div class="scr"><div class="hd"><button class="back" aria-label="처음으로">←</button>⚙️ 부모 설정</div>
  <div class="form">
    <label class="row">아이 이름<input class="inp name" maxlength="10" placeholder="이름을 적어 주세요"></label>
    <div class="row">안내 캐릭터<select class="inp"><option value="rabbit">🐰 토끼</option></select></div>
    <div class="row"><span>음성<br><small class="note">아이 이름은 글자로만 나오고 녹음 음성은 읽지 않아요</small></span>
      ${seg('voice', voice, [['recorded', '녹음 음성'], ['tts', '기계 음성']])}</div>
    <div class="row">이용 제한${seg('mode', limit.mode, [['off', '끄기'], ['minutes', '시간'], ['plays', '판 수']])}</div>
    ${r ? `<div class="row">${limit.mode === 'minutes' ? '하루 이용 시간' : '하루 판 수'}
      <div class="seg"><button data-step="-1" aria-label="줄이기">−</button><button class="on">${limit.value}${r[4]}</button><button data-step="1" aria-label="늘리기">+</button></div></div>` : ''}
    <div class="row">부모 비밀번호 (4자리)<div class="seg"><button data-pin="1">${hasPin() ? '바꾸기' : '정하기'}</button></div></div>
  </div></div>`;

  const name = root.querySelector('.name');
  name.value = get('app.childName', '');
  name.onchange = () => set('app.childName', name.value.trim());
  root.querySelector('select').onchange = e => set('app.character', e.target.value);

  root.querySelector('.scr').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (b.classList.contains('back')) { set('app.childName', name.value.trim()); go('home'); }
    else if (d.voice) { set('app.voiceMode', d.voice); settings(root); }
    else if (d.mode) {
      const apply = () => { setLimit(d.mode, RANGE[d.mode]?.[0] ?? 0); settings(root); };
      // 비밀번호 없이 제한을 켜면 풀 방법이 없으므로 먼저 정하게 한다
      d.mode !== 'off' && !hasPin() ? newPin(apply) : apply();
    } else if (d.step) {
      const [, step, min, max] = r;
      setLimit(limit.mode, Math.max(min, Math.min(max, limit.value + step * d.step)));
      settings(root);
    } else if (d.pin) newPin(() => settings(root));
  };
}
