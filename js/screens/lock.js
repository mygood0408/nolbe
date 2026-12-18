// 숫자 키패드, 비밀번호 확인·새로 정하기, 이용 제한 잠금 화면
import { checkPin, setPin, unlock } from '../core/progress.js';
import { say } from '../core/voice.js';
import { go } from '../main.js';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'];

// onSubmit(pin, setTitle) — 4자리를 누르고 ✓를 누르면 호출
function pad(title, onSubmit) {
  const el = document.createElement('div');
  el.className = 'pad';
  let pin = '';
  let t = title;
  const draw = () => {
    el.innerHTML = `<div class="t">${t}</div>
      <div class="pins">${[0, 1, 2, 3].map(i => `<i class="${i < pin.length ? 'f' : ''}"></i>`).join('')}</div>
      <div class="keys">${KEYS.map(k => `<button data-k="${k}" aria-label="${k === '⌫' ? '지우기' : k === '✓' ? '확인' : k}">${k}</button>`).join('')}</div>`;
  };
  const setTitle = (msg, shake = true) => {
    t = msg;
    draw();
    if (shake) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  };
  el.onclick = e => {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (!k) return;
    if (k === '⌫') pin = pin.slice(0, -1);
    else if (k === '✓') {
      if (pin.length < 4) return;
      const p = pin;
      pin = '';
      onSubmit(p, setTitle);
      return;
    } else if (pin.length < 4) pin += k;
    draw();
  };
  draw();
  return el;
}

function overlay(el) {
  const ov = document.createElement('div');
  ov.className = 'ov';
  const x = document.createElement('button');
  x.className = 'close';
  x.textContent = '✕';
  x.setAttribute('aria-label', '닫기');
  x.onclick = () => ov.remove();
  ov.append(el, x);
  document.getElementById('app').append(ov);
  return ov;
}

export function askPin(onOk) {
  const ov = overlay(pad('부모님 비밀번호', async (p, setTitle) => {
    if (await checkPin(p)) { ov.remove(); onOk(); } else setTitle('비밀번호가 달라요');
  }));
}

export function newPin(onDone) {
  let first = '';
  const ov = overlay(pad('새 비밀번호 4자리', async (p, setTitle) => {
    if (!first) { first = p; setTitle('한 번 더 눌러 주세요', false); return; }
    if (p !== first) { first = ''; setTitle('서로 달라요. 처음부터 다시'); return; }
    await setPin(p);
    ov.remove();
    onDone();
  }));
}

export default function lock(root) {
  root.innerHTML = `<div class="scr lock"><div class="sleep"><div class="e">🌙🐰</div>
    <h3>오늘 놀이 시간이 끝났어요</h3><p>내일 또 만나요!</p></div></div>`;
  root.firstElementChild.append(pad('부모님 비밀번호', async (p, setTitle) => {
    if (await unlock(p)) go('home'); else setTitle('비밀번호가 달라요');
  }));
  say('오늘 놀이 시간이 끝났어요. 내일 또 만나요!');
}
