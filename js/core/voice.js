// 안내 음성. audio/index.json(문장 → 녹음 파일)에 있으면 녹음을, 없거나 설정이 기계 음성이면 TTS로 읽는다.
// p = { say: 말풍선 문장, voice?: 소리로 읽을 문장(아이 이름처럼 녹음할 수 없는 말을 뺀 것) }
// 문장을 바꾸거나 늘리면 tools/record.py로 녹음을 다시 만든다.
import { get } from './store.js';

// 게임 데이터(games/*.json) 밖에서 읽는 문장
export const LINES = {
  praise: ['잘했어!', '최고야!', '맞았어!', '멋져!'],
  retry: ['괜찮아, 다시 해볼까?', '천천히 다시 찾아보자.'],
  count: ['하나!', '둘!', '셋!', '넷!', '다섯!', '여섯!', '일곱!', '여덟!', '아홉!', '열!'],
  stamp: '참 잘했어요! 도장 쾅!',
  again: '끝까지 잘했어! 다음엔 도장을 받아 보자!',
  bookDone: '스티커북을 다 채웠어! 선물 쿠폰이 생겼어!',
  home: '오늘은 뭐 하고 놀까?',
  cats: ['숫자 놀이!', '한글 놀이!', '찾기 놀이!', '생각 놀이!', '오감 놀이!'],
  soon: '곧 만나요!',
  lastHint: '반짝이는 카드를 눌러 봐.',
  locked: '오늘 놀이 시간이 끝났어요. 내일 또 만나요!',
};

let files = {};
// 앱을 켜자마자 읽는 문장도 녹음으로 나오도록, 목록을 다 읽은 뒤에 말한다
const ready = globalThis.document && fetch('audio/index.json').then(r => r.json()).then(j => { files = j; }).catch(() => {});

const audio = globalThis.Audio && new Audio();
let finish = () => {}; // 지금 읽는 문장의 약속을 끝낸다
let voice;

export function stop() {
  finish();
  audio.pause();
  speechSynthesis.cancel();
}

// 다 읽었거나 멈추면 끝나는 약속을 돌려준다
export function say(p) {
  if (typeof p === 'string') p = { say: p };
  stop();
  return new Promise(resolve => {
    let timer;
    const done = finish = () => { clearTimeout(timer); audio.onended = audio.onerror = null; resolve(); };
    const tts = () => {
      if (finish !== done) return; // 그사이 다른 문장으로 넘어갔다
      const u = new SpeechSynthesisUtterance(p.say);
      u.lang = 'ko-KR';
      u.rate = 0.9;
      u.pitch = 1.1;
      voice ??= speechSynthesis.getVoices().find(v => v.lang.startsWith('ko'));
      if (voice) u.voice = voice;
      u.onend = u.onerror = done;
      speechSynthesis.speak(u);
      timer = setTimeout(done, 1500 + p.say.length * 200); // 끝 신호를 안 주는 기기 대비
    };
    ready.then(() => {
      if (finish !== done) return;
      const file = get('app.voiceMode', 'recorded') === 'recorded' && files[p.voice ?? p.say];
      if (!file) return tts();
      audio.src = `audio/${file}`;
      audio.onended = done;
      audio.onerror = tts;
      audio.play().catch(e => { if (e.name === 'NotAllowedError') done(); }); // 화면을 누르기 전이라 소리가 막힘. 파일 문제는 onerror가 맡는다
    });
  });
}
